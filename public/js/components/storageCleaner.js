/**
 * @file public/js/components/storageCleaner.js
 * @description Interactive Storage Cleaner & Scheduled Custom Clean UI controller allowing per-item keep/clean selection and automated cleanup rules.
 * @module StorageCleanerComponent
 * @dependencies api, ModalDialog
 * @author Agent Architecture Directive
 */

class StorageCleaner {
  constructor({ onCleanComplete, showToast }) {
    this.modal = document.getElementById('cleaner-modal');
    this.onCleanComplete = onCleanComplete || (() => {});
    this.showToast = showToast || (() => {});

    this.scanItems = [];
    this.selectedIds = new Set();
    this.activeCategory = 'all';

    if (this.modal) {
      this.initEvents();
    }
  }

  formatBytes(bytes) {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }

  escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  getCategoryLabel(cat) {
    const labels = {
      temp_logs: 'Temp & Logs',
      stale_chunks: 'Orphaned Chunks',
      empty_dirs: 'Empty Folders',
      large_old: 'Large Files (>=50MB)',
      custom_ext: 'Custom Extensions'
    };
    return labels[cat] || cat;
  }

  initEvents() {
    // Tab switching
    this.modal.querySelectorAll('.cleaner-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        const target = tab.getAttribute('data-tab');
        this.switchTab(target);
      });
    });

    // Scope toggles (Interactive Scan)
    const scanScope = document.getElementById('cleaner-scan-scope');
    const scanPathRow = document.getElementById('cleaner-scan-path-row');
    scanScope.addEventListener('change', () => {
      scanPathRow.classList.toggle('hidden', scanScope.value !== 'path');
    });

    document.getElementById('btn-cleaner-browse-scan').addEventListener('click', async () => {
      const current = document.getElementById('cleaner-scan-path').value;
      const chosen = await ModalDialog.folderPicker({
        title: 'Select Scan Folder',
        message: 'Choose which folder to scan for cleanable items:',
        initialPath: current,
        confirmText: 'Use This Folder'
      });
      if (chosen !== null) {
        document.getElementById('cleaner-scan-path').value = chosen || '/';
        document.getElementById('cleaner-scan-path').dataset.rawPath = chosen;
      }
    });

    // Scope toggles (Scheduled Rule)
    const ruleScope = document.getElementById('rule-scope');
    const rulePathRow = document.getElementById('rule-path-row');
    ruleScope.addEventListener('change', () => {
      rulePathRow.classList.toggle('hidden', ruleScope.value !== 'path');
    });

    document.getElementById('btn-rule-browse-path').addEventListener('click', async () => {
      const current = document.getElementById('rule-target-path').dataset.rawPath || '';
      const chosen = await ModalDialog.folderPicker({
        title: 'Select Rule Target Folder',
        message: 'Choose the folder for this scheduled cleanup rule:',
        initialPath: current,
        confirmText: 'Select Folder'
      });
      if (chosen !== null) {
        document.getElementById('rule-target-path').value = chosen || '/';
        document.getElementById('rule-target-path').dataset.rawPath = chosen;
      }
    });

    // Scan button
    document.getElementById('btn-cleaner-scan').addEventListener('click', () => this.runScan());

    // Bulk Keep/Clean buttons
    document.getElementById('btn-cleaner-select-recommended').addEventListener('click', () => {
      this.selectedIds.clear();
      this.scanItems.forEach(item => {
        if (item.recommendedAction === 'clean') {
          this.selectedIds.add(item.id);
        }
      });
      this.renderScanItems();
    });

    document.getElementById('btn-cleaner-keep-all').addEventListener('click', () => {
      this.selectedIds.clear();
      this.renderScanItems();
    });

    // Execute clean
    document.getElementById('btn-cleaner-execute').addEventListener('click', () => this.executeSelected());

    // Create scheduled rule
    document.getElementById('cleaner-rule-form').addEventListener('submit', (e) => {
      e.preventDefault();
      this.createRule();
    });
  }

  open(defaultPath = '') {
    this.modal.classList.remove('hidden');
    if (defaultPath) {
      const input = document.getElementById('cleaner-scan-path');
      input.value = defaultPath;
      input.dataset.rawPath = defaultPath;
    }
    this.switchTab('scan');
  }

  switchTab(tabName) {
    this.modal.querySelectorAll('.cleaner-tab').forEach(btn => {
      const active = btn.getAttribute('data-tab') === tabName;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    document.getElementById('cleaner-tab-scan').classList.toggle('hidden', tabName !== 'scan');
    document.getElementById('cleaner-tab-schedule').classList.toggle('hidden', tabName !== 'schedule');
    document.getElementById('cleaner-footer').classList.toggle('hidden', tabName !== 'scan' || this.scanItems.length === 0);

    if (tabName === 'schedule') {
      this.loadRulesAndLogs();
    }
  }

  async runScan() {
    const btn = document.getElementById('btn-cleaner-scan');
    const originalHtml = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Scanning...';

    try {
      const scope = document.getElementById('cleaner-scan-scope').value;
      const targetPath = scope === 'path' ? (document.getElementById('cleaner-scan-path').dataset.rawPath || '') : '';
      const minAgeDays = parseInt(document.getElementById('cleaner-scan-age').value, 10) || 0;
      const customExtensions = document.getElementById('cleaner-scan-ext').value.trim();

      const res = await api.scanCleaner({ scope, targetPath, minAgeDays, customExtensions });
      this.scanItems = res.items || [];
      this.activeCategory = 'all';
      this.selectedIds.clear();

      // Default selection: mark recommendedAction === 'clean' as selected to clean; 'keep' remains unchecked
      this.scanItems.forEach(item => {
        if (item.recommendedAction === 'clean') {
          this.selectedIds.add(item.id);
        }
      });

      const emptyHint = document.getElementById('cleaner-scan-empty');
      const resultsSection = document.getElementById('cleaner-results-section');
      const footer = document.getElementById('cleaner-footer');

      if (this.scanItems.length === 0) {
        resultsSection.classList.add('hidden');
        footer.classList.add('hidden');
        emptyHint.classList.remove('hidden');
        emptyHint.innerHTML = '<i class="fa-solid fa-circle-check" style="color:var(--accent-emerald);"></i><p>Storage looks clean! No matching temporary files, orphaned chunks, or empty folders were found.</p>';
      } else {
        emptyHint.classList.add('hidden');
        resultsSection.classList.remove('hidden');
        footer.classList.remove('hidden');
        this.renderCategoryFilters(res.summary.categories || {});
        this.renderScanItems();
      }
    } catch (err) {
      this.showToast(err.message || 'Scan failed', 'error');
    } finally {
      btn.disabled = false;
      btn.innerHTML = originalHtml;
    }
  }

  renderCategoryFilters(categories) {
    const container = document.getElementById('cleaner-category-filters');
    const chips = [
      `<button type="button" class="cleaner-chip ${this.activeCategory === 'all' ? 'active' : ''}" data-cat="all">All (${this.scanItems.length})</button>`
    ];
    for (const [cat, stats] of Object.entries(categories)) {
      chips.push(`<button type="button" class="cleaner-chip ${this.activeCategory === cat ? 'active' : ''}" data-cat="${cat}">${this.getCategoryLabel(cat)} (${stats.count})</button>`);
    }
    container.innerHTML = chips.join('');

    container.querySelectorAll('.cleaner-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        this.activeCategory = chip.getAttribute('data-cat');
        container.querySelectorAll('.cleaner-chip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        this.renderScanItems();
      });
    });
  }

  renderScanItems() {
    const listEl = document.getElementById('cleaner-items-list');
    const filtered = this.activeCategory === 'all'
      ? this.scanItems
      : this.scanItems.filter(i => i.category === this.activeCategory);

    listEl.innerHTML = filtered.map(item => {
      const checked = this.selectedIds.has(item.id);
      const badgeClass = checked ? 'pill-clean' : 'pill-keep';
      const badgeText = checked ? 'Clean' : 'Keep';
      return `
        <label class="cleaner-item-row ${checked ? 'is-clean' : 'is-keep'}" data-id="${item.id}">
          <input type="checkbox" class="cleaner-item-check" value="${item.id}" ${checked ? 'checked' : ''}>
          <div class="cleaner-item-info">
            <div class="cleaner-item-name" title="${this.escapeHtml(item.relativePath)}">${this.escapeHtml(item.name)}</div>
            <div class="cleaner-item-meta">${this.escapeHtml(item.relativePath)} • ${this.getCategoryLabel(item.category)} • ${item.ageDays}d old</div>
          </div>
          <div class="cleaner-item-right">
            <span class="cleaner-item-size">${item.kind === 'dir' ? 'Empty Dir' : this.formatBytes(item.size)}</span>
            <span class="cleaner-action-pill ${badgeClass}">${badgeText}</span>
          </div>
        </label>
      `;
    }).join('');

    listEl.querySelectorAll('.cleaner-item-check').forEach(checkbox => {
      checkbox.addEventListener('change', () => {
        const id = checkbox.value;
        if (checkbox.checked) {
          this.selectedIds.add(id);
        } else {
          this.selectedIds.delete(id);
        }
        const row = checkbox.closest('.cleaner-item-row');
        const pill = row.querySelector('.cleaner-action-pill');
        row.classList.toggle('is-clean', checkbox.checked);
        row.classList.toggle('is-keep', !checkbox.checked);
        pill.className = `cleaner-action-pill ${checkbox.checked ? 'pill-clean' : 'pill-keep'}`;
        pill.textContent = checkbox.checked ? 'Clean' : 'Keep';
        this.updateSummary();
      });
    });

    this.updateSummary();
  }

  updateSummary() {
    let selectedCount = 0;
    let selectedBytes = 0;
    for (const item of this.scanItems) {
      if (this.selectedIds.has(item.id)) {
        selectedCount++;
        selectedBytes += item.size;
      }
    }

    const summaryEl = document.getElementById('cleaner-summary-text');
    const execBtn = document.getElementById('btn-cleaner-execute');
    const execLabel = document.getElementById('btn-cleaner-execute-label');

    summaryEl.textContent = `${this.scanItems.length} found • ${selectedCount} marked to Clean (${this.formatBytes(selectedBytes)})`;
    execBtn.disabled = selectedCount === 0;
    execLabel.textContent = `Clean Selected (${selectedCount} • ${this.formatBytes(selectedBytes)})`;
  }

  async executeSelected() {
    const toDelete = this.scanItems.filter(item => this.selectedIds.has(item.id));
    if (toDelete.length === 0) return;

    const totalBytes = toDelete.reduce((sum, i) => sum + i.size, 0);
    const confirmed = await ModalDialog.confirm({
      title: 'Confirm Storage Cleanup',
      message: `Permanently delete <strong>${toDelete.length} selected item(s)</strong> and free <strong>${this.formatBytes(totalBytes)}</strong>?<br><small style="color:var(--text-dim); display:inline-block; margin-top:4px;">Unchecked items marked "Keep" will not be touched.</small>`,
      icon: 'fa-broom',
      confirmText: 'Clean Permanently',
      confirmIcon: 'fa-trash-can',
      cancelText: 'Cancel',
      danger: true
    });

    if (!confirmed) return;

    const btn = document.getElementById('btn-cleaner-execute');
    btn.disabled = true;
    try {
      const scope = document.getElementById('cleaner-scan-scope').value;
      const res = await api.executeCleaner({ items: toDelete, scope });
      this.showToast(`Cleaned ${res.deletedCount} item(s), freed ${this.formatBytes(res.freedBytes)}`, 'success');
      await this.runScan();
      this.onCleanComplete();
    } catch (err) {
      this.showToast(err.message || 'Cleanup failed', 'error');
    } finally {
      btn.disabled = false;
    }
  }

  async loadRulesAndLogs() {
    const rulesList = document.getElementById('cleaner-rules-list');
    const logsList = document.getElementById('cleaner-logs-list');

    try {
      const data = await api.getCleanerRules();
      const rules = data.rules || [];
      const logs = data.logs || [];

      if (rules.length === 0) {
        rulesList.innerHTML = '<div class="cleaner-empty-small">No scheduled cleanup rules configured yet.</div>';
      } else {
        rulesList.innerHTML = rules.map(rule => `
          <div class="cleaner-rule-card" data-rule-id="${rule.id}">
            <div class="cleaner-rule-main">
              <div class="cleaner-rule-title">
                <strong>${this.escapeHtml(rule.name)}</strong>
                <span class="cleaner-scope-tag">${rule.scope === 'global' ? 'Global' : this.escapeHtml(rule.target_path || 'Path')}</span>
              </div>
              <div class="cleaner-rule-meta">
                Every ${rule.interval_hours}h • Min age: ${rule.min_age_days}d • Categories: ${rule.categories.map(c => this.getCategoryLabel(c)).join(', ')}
                ${rule.last_run_at ? `<br>Last run: ${new Date(rule.last_run_at).toLocaleString()} (${rule.last_deleted_count} items, ${this.formatBytes(rule.last_freed_bytes)})` : '<br>Not run yet'}
              </div>
            </div>
            <div class="cleaner-rule-actions">
              <label class="toggle-switch" title="Enable or disable rule">
                <input type="checkbox" class="rule-toggle-input" ${rule.enabled ? 'checked' : ''}>
                <span class="toggle-slider"></span>
              </label>
              <button type="button" class="btn btn-secondary btn-sm btn-rule-run" title="Run Now">
                <i class="fa-solid fa-play"></i>
              </button>
              <button type="button" class="btn-icon danger-icon btn-rule-delete" title="Delete Rule" aria-label="Delete rule">
                <i class="fa-solid fa-trash-can"></i>
              </button>
            </div>
          </div>
        `).join('');

        rulesList.querySelectorAll('.cleaner-rule-card').forEach(card => {
          const ruleId = card.getAttribute('data-rule-id');

          card.querySelector('.rule-toggle-input').addEventListener('change', async (e) => {
            try {
              await api.updateCleanerRule(ruleId, { enabled: e.target.checked });
              this.showToast(`Schedule ${e.target.checked ? 'enabled' : 'paused'}`, 'info');
            } catch (err) {
              this.showToast(err.message, 'error');
              e.target.checked = !e.target.checked;
            }
          });

          card.querySelector('.btn-rule-run').addEventListener('click', async (e) => {
            const runBtn = e.currentTarget;
            runBtn.disabled = true;
            try {
              const res = await api.runCleanerRule(ruleId);
              this.showToast(`Rule ran: cleaned ${res.deletedCount} item(s), freed ${this.formatBytes(res.freedBytes)}`, 'success');
              this.loadRulesAndLogs();
              this.onCleanComplete();
            } catch (err) {
              this.showToast(err.message, 'error');
            } finally {
              runBtn.disabled = false;
            }
          });

          card.querySelector('.btn-rule-delete').addEventListener('click', async () => {
            const ok = await ModalDialog.confirm({
              title: 'Delete Scheduled Rule',
              message: 'Remove this scheduled cleanup rule?',
              icon: 'fa-trash-can',
              confirmText: 'Delete Rule',
              danger: true
            });
            if (!ok) return;
            try {
              await api.deleteCleanerRule(ruleId);
              this.showToast('Scheduled rule deleted', 'success');
              this.loadRulesAndLogs();
            } catch (err) {
              this.showToast(err.message, 'error');
            }
          });
        });
      }

      if (logs.length === 0) {
        logsList.innerHTML = '<div class="cleaner-empty-small">No cleanup executions recorded yet.</div>';
      } else {
        logsList.innerHTML = logs.map(log => `
          <div class="cleaner-log-row">
            <span><strong>${this.escapeHtml(log.rule_name)}</strong> (${log.scope})</span>
            <span>${log.deleted_count} deleted • ${this.formatBytes(log.freed_bytes)} • ${new Date(log.executed_at).toLocaleString()}</span>
          </div>
        `).join('');
      }
    } catch (err) {
      rulesList.innerHTML = `<div class="cleaner-empty-small" style="color:var(--accent-rose);">${this.escapeHtml(err.message)}</div>`;
    }
  }

  async createRule() {
    const name = document.getElementById('rule-name').value.trim();
    const scope = document.getElementById('rule-scope').value;
    const targetPath = scope === 'path' ? (document.getElementById('rule-target-path').dataset.rawPath || '') : '';
    const customExtensions = document.getElementById('rule-custom-ext').value.trim();
    const minAgeDays = parseInt(document.getElementById('rule-min-age').value, 10) || 0;
    const intervalHours = parseInt(document.getElementById('rule-interval').value, 10) || 24;
    const categories = Array.from(document.querySelectorAll('input[name="rule-cat"]:checked')).map(el => el.value);

    if (!name) {
      this.showToast('Please enter a rule name', 'warning');
      return;
    }
    if (scope === 'path' && !targetPath) {
      this.showToast('Please browse and select a target folder path', 'warning');
      return;
    }
    if (categories.length === 0) {
      this.showToast('Select at least one cleanup category', 'warning');
      return;
    }

    const btn = document.getElementById('btn-create-rule');
    btn.disabled = true;
    try {
      await api.createCleanerRule({
        name,
        scope,
        targetPath,
        categories,
        customExtensions,
        minAgeDays,
        intervalHours,
        enabled: true
      });
      document.getElementById('cleaner-rule-form').reset();
      document.getElementById('rule-path-row').classList.add('hidden');
      this.showToast(`Scheduled rule "${name}" created`, 'success');
      this.loadRulesAndLogs();
    } catch (err) {
      this.showToast(err.message || 'Failed to create rule', 'error');
    } finally {
      btn.disabled = false;
    }
  }
}

