/**
 * @file server/services/cleanerService.js
 * @description Storage cleaner service providing interactive scanning, selective deletion, and scheduled custom cleanup rules.
 * @module CleanerService
 * @dependencies fs, path, crypto, config, db, security
 * @author Agent Architecture Directive
 */

const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const crypto = require('crypto');
const { ROOT_STORAGE_PATH, CHUNK_STORAGE_PATH } = require('../config');
const { dbQuery } = require('../db');
const { validateAndResolvePath } = require('../middleware/security');

const TEMP_LOG_EXTENSIONS = new Set(['.tmp', '.temp', '.bak', '.old', '.swp', '.swo', '.log', '.part', '.crdownload']);
const TEMP_FILENAMES = new Set(['thumbs.db', '.ds_store', 'desktop.ini', '.trashes']);
const LARGE_FILE_THRESHOLD_BYTES = 50 * 1024 * 1024; // 50 MB
const MAX_SCAN_DEPTH = 12;

class CleanerService {
  constructor() {
    this.schedulerTimer = null;
    this.isRunningScheduled = false;
  }

  /**
   * Normalize comma-separated or array custom extensions to lowercase `.ext` set
   */
  _parseExtensions(customExtensions) {
    if (!customExtensions) return new Set();
    const list = Array.isArray(customExtensions)
      ? customExtensions
      : String(customExtensions).split(',');
    const result = new Set();
    for (const raw of list) {
      const trimmed = String(raw).trim().toLowerCase();
      if (!trimmed) continue;
      result.add(trimmed.startsWith('.') ? trimmed : `.${trimmed}`);
    }
    return result;
  }

  /**
   * Recursively calculate directory size for chunk sessions
   */
  async _getDirSize(dirPath) {
    let total = 0;
    try {
      const entries = await fsp.readdir(dirPath, { withFileTypes: true });
      for (const entry of entries) {
        const full = path.join(dirPath, entry.name);
        if (entry.isDirectory()) {
          total += await this._getDirSize(full);
        } else if (entry.isFile()) {
          const s = await fsp.stat(full);
          total += s.size;
        }
      }
    } catch (e) {
      // Ignore unreadable entries
    }
    return total;
  }

  /**
   * Scan storage (global or specific folder path) and return candidate items for interactive keep/clean selection
   */
  async scanStorage({ scope = 'global', targetPath = '', minAgeDays = 0, customExtensions = '' } = {}) {
    const cleanScope = scope === 'path' ? 'path' : 'global';
    const scanRoot = cleanScope === 'path' && targetPath
      ? validateAndResolvePath(targetPath)
      : ROOT_STORAGE_PATH;

    const rootStats = await fsp.stat(scanRoot);
    if (!rootStats.isDirectory()) {
      const err = new Error('Target path is not a directory');
      err.status = 400;
      throw err;
    }

    const parsedMinAge = Math.max(0, Number(minAgeDays) || 0);
    const minAgeMs = parsedMinAge * 24 * 60 * 60 * 1000;
    const now = Date.now();
    const customExtSet = this._parseExtensions(customExtensions);

    const items = [];

    // 1. Scan directory tree for temp/logs, custom extensions, empty dirs, and large old files
    const walkDir = async (dirPath, depth = 0) => {
      if (depth > MAX_SCAN_DEPTH) return;
      let entries;
      try {
        entries = await fsp.readdir(dirPath, { withFileTypes: true });
      } catch (e) {
        return;
      }

      if (entries.length === 0 && dirPath !== scanRoot) {
        try {
          const st = await fsp.stat(dirPath);
          const ageMs = now - st.mtimeMs;
          if (ageMs >= minAgeMs) {
            items.push({
              id: crypto.createHash('md5').update(`dir:${dirPath}`).digest('hex').slice(0, 12),
              kind: 'dir',
              category: 'empty_dirs',
              name: path.basename(dirPath),
              path: dirPath,
              relativePath: path.relative(ROOT_STORAGE_PATH, dirPath) || path.basename(dirPath),
              size: 0,
              modifiedAt: st.mtime,
              ageDays: Math.floor(ageMs / (24 * 60 * 60 * 1000)),
              recommendedAction: 'clean'
            });
          }
        } catch (e) {
          // Ignore stat errors
        }
        return;
      }

      for (const entry of entries) {
        const fullPath = path.join(dirPath, entry.name);
        if (entry.isSymbolicLink()) continue;

        if (entry.isDirectory()) {
          await walkDir(fullPath, depth + 1);
        } else if (entry.isFile()) {
          try {
            const st = await fsp.stat(fullPath);
            const ageMs = now - st.mtimeMs;
            if (ageMs < minAgeMs) continue;

            const lowerName = entry.name.toLowerCase();
            const ext = path.extname(lowerName);
            const ageDays = Math.floor(ageMs / (24 * 60 * 60 * 1000));

            let category = null;
            let recommendedAction = 'clean';

            if (customExtSet.size > 0 && customExtSet.has(ext)) {
              category = 'custom_ext';
              recommendedAction = 'clean';
            } else if (TEMP_LOG_EXTENSIONS.has(ext) || TEMP_FILENAMES.has(lowerName)) {
              category = 'temp_logs';
              recommendedAction = 'clean';
            } else if (st.size >= LARGE_FILE_THRESHOLD_BYTES) {
              category = 'large_old';
              recommendedAction = 'keep'; // Safe default: user must explicitly opt in
            }

            if (category) {
              items.push({
                id: crypto.createHash('md5').update(`file:${fullPath}`).digest('hex').slice(0, 12),
                kind: 'file',
                category,
                name: entry.name,
                path: fullPath,
                relativePath: path.relative(ROOT_STORAGE_PATH, fullPath) || entry.name,
                size: st.size,
                modifiedAt: st.mtime,
                ageDays,
                recommendedAction
              });
            }
          } catch (e) {
            // Ignore unreadable file
          }
        }
      }
    };

    await walkDir(scanRoot, 0);

    // 2. For global scan, also inspect stale chunk upload sessions
    if (cleanScope === 'global') {
      try {
        const chunkEntries = await fsp.readdir(CHUNK_STORAGE_PATH, { withFileTypes: true });
        for (const entry of chunkEntries) {
          if (!entry.isDirectory()) continue;
          const sessionDir = path.join(CHUNK_STORAGE_PATH, entry.name);
          const st = await fsp.stat(sessionDir);
          const ageMs = now - st.mtimeMs;
          // For chunks, respect minAgeDays if set; otherwise flag chunks older than 24h as stale or all if minAgeDays=0
          if (ageMs >= minAgeMs) {
            const size = await this._getDirSize(sessionDir);
            items.push({
              id: `chunk_${entry.name.slice(0, 10)}`,
              kind: 'chunk_session',
              category: 'stale_chunks',
              name: `Upload Buffer (${entry.name.slice(0, 8)}...)`,
              path: sessionDir,
              relativePath: `.chunks/${entry.name}`,
              size,
              modifiedAt: st.mtime,
              ageDays: Math.floor(ageMs / (24 * 60 * 60 * 1000)),
              recommendedAction: 'clean',
              sessionId: entry.name
            });
          }
        }
      } catch (e) {
        // Ignore chunk dir scan error
      }
    }

    // Sort: recommended clean first, then largest size descending
    items.sort((a, b) => {
      if (a.recommendedAction !== b.recommendedAction) {
        return a.recommendedAction === 'clean' ? -1 : 1;
      }
      return b.size - a.size;
    });

    const categories = {};
    let totalReclaimableBytes = 0;
    for (const item of items) {
      if (!categories[item.category]) {
        categories[item.category] = { count: 0, bytes: 0 };
      }
      categories[item.category].count++;
      categories[item.category].bytes += item.size;
      if (item.recommendedAction === 'clean') {
        totalReclaimableBytes += item.size;
      }
    }

    return {
      scope: cleanScope,
      scanRoot,
      summary: {
        totalCandidates: items.length,
        totalReclaimableBytes,
        categories
      },
      items
    };
  }

  /**
   * Execute selective cleanup on user-confirmed items
   */
  async executeClean(items = [], { ruleId = null, ruleName = 'Interactive Clean', scope = 'global' } = {}) {
    if (!Array.isArray(items) || items.length === 0) {
      return { deletedCount: 0, freedBytes: 0, errors: [] };
    }

    let deletedCount = 0;
    let freedBytes = 0;
    const errors = [];

    for (const item of items) {
      try {
        if (item.kind === 'chunk_session') {
          const resolved = path.resolve(item.path || '');
          if (!resolved.startsWith(CHUNK_STORAGE_PATH + path.sep)) {
            throw new Error('Invalid chunk session path');
          }
          if (fs.existsSync(resolved)) {
            const size = await this._getDirSize(resolved);
            await fsp.rm(resolved, { recursive: true, force: true });
            if (item.sessionId) {
              await dbQuery.run('DELETE FROM upload_chunks WHERE session_id = ?', [item.sessionId]);
              await dbQuery.run('DELETE FROM upload_sessions WHERE id = ?', [item.sessionId]);
            }
            deletedCount++;
            freedBytes += size;
          }
        } else if (item.kind === 'dir') {
          const safeDir = validateAndResolvePath(item.path);
          if (safeDir === ROOT_STORAGE_PATH) {
            throw new Error('Cannot delete root storage directory');
          }
          if (fs.existsSync(safeDir)) {
            const entries = await fsp.readdir(safeDir);
            if (entries.length === 0) {
              await fsp.rmdir(safeDir);
              deletedCount++;
            } else {
              throw new Error(`Directory "${path.basename(safeDir)}" is no longer empty`);
            }
          }
        } else {
          const safeFile = validateAndResolvePath(item.path);
          if (fs.existsSync(safeFile)) {
            const st = await fsp.stat(safeFile);
            if (!st.isFile()) {
              throw new Error('Target is not a file');
            }
            await fsp.unlink(safeFile);
            deletedCount++;
            freedBytes += st.size;
          }
        }
      } catch (err) {
        errors.push({ path: item.path, error: err.message });
      }
    }

    if (deletedCount > 0 || ruleId) {
      await dbQuery.run(
        'INSERT INTO cleaner_logs (rule_id, rule_name, scope, deleted_count, freed_bytes) VALUES (?, ?, ?, ?, ?)',
        [ruleId, ruleName, scope, deletedCount, freedBytes]
      );
    }

    return { deletedCount, freedBytes, errors };
  }

  /**
   * List all scheduled custom clean rules and recent execution logs
   */
  async getRulesAndLogs() {
    const rules = await dbQuery.all('SELECT * FROM cleaner_rules ORDER BY created_at DESC');
    const logs = await dbQuery.all('SELECT * FROM cleaner_logs ORDER BY executed_at DESC LIMIT 15');

    return {
      rules: rules.map(r => ({
        ...r,
        categories: this._safeJsonParse(r.categories, []),
        enabled: !!r.enabled
      })),
      logs
    };
  }

  _safeJsonParse(raw, fallback) {
    try {
      return JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  }

  /**
   * Create a new scheduled custom clean rule
   */
  async createRule({ name, scope = 'global', targetPath = '', categories = [], customExtensions = '', minAgeDays = 7, intervalHours = 24, enabled = true }) {
    const cleanName = String(name || '').trim();
    if (!cleanName) {
      const err = new Error('Rule name is required');
      err.status = 400;
      throw err;
    }

    const cleanScope = scope === 'path' ? 'path' : 'global';
    let cleanTargetPath = '';
    if (cleanScope === 'path') {
      const resolved = validateAndResolvePath(targetPath);
      const st = await fsp.stat(resolved);
      if (!st.isDirectory()) {
        const err = new Error('Target path must be a valid directory');
        err.status = 400;
        throw err;
      }
      cleanTargetPath = resolved;
    }

    const cleanCategories = Array.isArray(categories) && categories.length > 0
      ? categories
      : ['temp_logs', 'stale_chunks'];

    const id = 'clr_' + crypto.randomBytes(6).toString('hex');
    const cleanMinAge = Math.max(0, parseInt(minAgeDays, 10) || 0);
    const cleanInterval = Math.max(1, parseInt(intervalHours, 10) || 24);
    const cleanExt = String(customExtensions || '').trim();

    await dbQuery.run(
      `INSERT INTO cleaner_rules (id, name, scope, target_path, categories, custom_extensions, min_age_days, interval_hours, enabled)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, cleanName, cleanScope, cleanTargetPath, JSON.stringify(cleanCategories), cleanExt, cleanMinAge, cleanInterval, enabled ? 1 : 0]
    );

    return {
      id,
      name: cleanName,
      scope: cleanScope,
      target_path: cleanTargetPath,
      categories: cleanCategories,
      custom_extensions: cleanExt,
      min_age_days: cleanMinAge,
      interval_hours: cleanInterval,
      enabled: !!enabled
    };
  }

  /**
   * Update an existing rule (toggle enabled or modify settings)
   */
  async updateRule(id, updates = {}) {
    const existing = await dbQuery.get('SELECT * FROM cleaner_rules WHERE id = ?', [id]);
    if (!existing) {
      const err = new Error('Cleaner rule not found');
      err.status = 404;
      throw err;
    }

    const enabled = updates.enabled !== undefined ? (updates.enabled ? 1 : 0) : existing.enabled;
    const minAgeDays = updates.minAgeDays !== undefined ? Math.max(0, parseInt(updates.minAgeDays, 10) || 0) : existing.min_age_days;
    const intervalHours = updates.intervalHours !== undefined ? Math.max(1, parseInt(updates.intervalHours, 10) || 24) : existing.interval_hours;

    await dbQuery.run(
      'UPDATE cleaner_rules SET enabled = ?, min_age_days = ?, interval_hours = ? WHERE id = ?',
      [enabled, minAgeDays, intervalHours, id]
    );

    return { id, enabled: !!enabled, min_age_days: minAgeDays, interval_hours: intervalHours };
  }

  /**
   * Delete a scheduled cleaner rule
   */
  async deleteRule(id) {
    const info = await dbQuery.run('DELETE FROM cleaner_rules WHERE id = ?', [id]);
    if (info.changes === 0) {
      const err = new Error('Cleaner rule not found');
      err.status = 404;
      throw err;
    }
    return { success: true };
  }

  /**
   * Execute a specific scheduled rule immediately
   */
  async runRuleById(id) {
    const rule = await dbQuery.get('SELECT * FROM cleaner_rules WHERE id = ?', [id]);
    if (!rule) {
      const err = new Error('Cleaner rule not found');
      err.status = 404;
      throw err;
    }

    const allowedCategories = new Set(this._safeJsonParse(rule.categories, []));
    const scanResult = await this.scanStorage({
      scope: rule.scope,
      targetPath: rule.target_path,
      minAgeDays: rule.min_age_days,
      customExtensions: rule.custom_extensions
    });

    const targets = scanResult.items.filter(item => allowedCategories.has(item.category));
    const execResult = await this.executeClean(targets, {
      ruleId: rule.id,
      ruleName: rule.name,
      scope: rule.scope
    });

    const nowIso = new Date().toISOString();
    await dbQuery.run(
      'UPDATE cleaner_rules SET last_run_at = ?, last_freed_bytes = ?, last_deleted_count = ? WHERE id = ?',
      [nowIso, execResult.freedBytes, execResult.deletedCount, rule.id]
    );

    return {
      ruleId: rule.id,
      ruleName: rule.name,
      ...execResult,
      executedAt: nowIso
    };
  }

  /**
   * Background scheduler checking due custom clean rules every 15 minutes
   */
  startScheduler(intervalMs = 15 * 60 * 1000) {
    if (this.schedulerTimer) return;

    const tick = async () => {
      if (this.isRunningScheduled) return;
      this.isRunningScheduled = true;
      try {
        const rules = await dbQuery.all('SELECT * FROM cleaner_rules WHERE enabled = 1');
        const now = Date.now();
        for (const rule of rules) {
          const intervalDueMs = (rule.interval_hours || 24) * 60 * 60 * 1000;
          const lastRunMs = rule.last_run_at ? new Date(rule.last_run_at).getTime() : 0;
          if (!lastRunMs || (now - lastRunMs) >= intervalDueMs) {
            try {
              const res = await this.runRuleById(rule.id);
              if (res.deletedCount > 0) {
                console.log(`[CleanerScheduler] Rule "${rule.name}" cleaned ${res.deletedCount} item(s), freed ${res.freedBytes} bytes.`);
              }
            } catch (ruleErr) {
              console.warn(`[CleanerScheduler] Rule "${rule.name}" failed:`, ruleErr.message);
            }
          }
        }
      } catch (err) {
        console.error('[CleanerScheduler] Tick error:', err.message);
      } finally {
        this.isRunningScheduled = false;
      }
    };

    // Run initial check 30s after startup, then periodically
    setTimeout(tick, 30 * 1000).unref();
    this.schedulerTimer = setInterval(tick, intervalMs);
    if (this.schedulerTimer.unref) this.schedulerTimer.unref();
    console.log('[CleanerScheduler] Background scheduled cleaner initialized.');
  }

  stopScheduler() {
    if (this.schedulerTimer) {
      clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
  }
}

module.exports = new CleanerService();

