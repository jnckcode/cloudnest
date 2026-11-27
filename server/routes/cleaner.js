/**
 * @file server/routes/cleaner.js
 * @description Express router exposing storage cleaner scan, selective execution, and scheduled custom clean rule endpoints.
 * @module CleanerRoutes
 * @dependencies express, cleanerService
 * @author Agent Architecture Directive
 */

const express = require('express');
const router = express.Router();
const cleanerService = require('../services/cleanerService');

/**
 * POST /api/cleaner/scan - Scan global or specific path for cleanable items
 */
router.post('/scan', async (req, res) => {
  try {
    const { scope = 'global', targetPath = '', minAgeDays = 0, customExtensions = '' } = req.body || {};
    const result = await cleanerService.scanStorage({ scope, targetPath, minAgeDays, customExtensions });
    res.json(result);
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

/**
 * POST /api/cleaner/execute - Delete only the user-selected items
 */
router.post('/execute', async (req, res) => {
  try {
    const { items = [], scope = 'global' } = req.body || {};
    const result = await cleanerService.executeClean(items, {
      ruleName: 'Interactive Clean',
      scope
    });
    res.json(result);
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

/**
 * GET /api/cleaner/rules - List scheduled custom clean rules and recent cleanup logs
 */
router.get('/rules', async (req, res) => {
  try {
    const data = await cleanerService.getRulesAndLogs();
    res.json(data);
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

/**
 * POST /api/cleaner/rules - Create a new scheduled custom clean rule
 */
router.post('/rules', async (req, res) => {
  try {
    const rule = await cleanerService.createRule(req.body || {});
    res.status(201).json(rule);
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

/**
 * PATCH /api/cleaner/rules/:id - Enable/disable or update a scheduled rule
 */
router.patch('/rules/:id', async (req, res) => {
  try {
    const updated = await cleanerService.updateRule(req.params.id, req.body || {});
    res.json(updated);
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

/**
 * DELETE /api/cleaner/rules/:id - Delete a scheduled rule
 */
router.delete('/rules/:id', async (req, res) => {
  try {
    const result = await cleanerService.deleteRule(req.params.id);
    res.json(result);
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

/**
 * POST /api/cleaner/rules/:id/run - Run a scheduled rule immediately
 */
router.post('/rules/:id/run', async (req, res) => {
  try {
    const result = await cleanerService.runRuleById(req.params.id);
    res.json(result);
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

module.exports = router;

