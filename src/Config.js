/**
 * Config.js
 * Central configuration for the Weekly Reporting Tool.
 * All sensitive values are stored in Apps Script PropertiesService
 * — never hardcoded in source code.
 *
 * HOW TO SET PROPERTIES:
 *   In Apps Script editor → Project Settings → Script Properties → Add row
 *
 *   Key                       | Example Value
 *   --------------------------|-----------------------------------------
 *   GCP_PROJECT_ID            | f1-analytics-portfolio-123456
 *   BQ_DATASET                | f1_marts
 *   GEMINI_API_KEY            | AIza...your key from aistudio.google.com
 *   REPORT_SHEET_NAME         | Weekly F1 Report
 *   EMAIL_RECIPIENTS          | you@gmail.com,colleague@gmail.com
 *   REPORT_TAB_NAME           | Report
 *   CONFIG_TAB_NAME           | Config
 */

const Config = {
  // ── BigQuery ──────────────────────────────────────────────────────────────
  get PROJECT_ID() {
    const val = PropertiesService.getScriptProperties().getProperty('GCP_PROJECT_ID');
    if (!val) throw new Error('Script property GCP_PROJECT_ID is not set. See Config.js for setup instructions.');
    return val;
  },

  get BQ_DATASET() {
    return PropertiesService.getScriptProperties().getProperty('BQ_DATASET') || 'f1_marts';
  },

  // ── Gemini ────────────────────────────────────────────────────────────────
  get GEMINI_API_KEY() {
    const val = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
    if (!val) throw new Error('Script property GEMINI_API_KEY is not set. Get a free key at aistudio.google.com.');
    return val;
  },

  GEMINI_ENDPOINT: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent',

  // ── Google Sheets ─────────────────────────────────────────────────────────
  get SHEET_NAME() {
    return PropertiesService.getScriptProperties().getProperty('REPORT_SHEET_NAME') || 'Weekly F1 Report';
  },

  get REPORT_TAB() {
    return PropertiesService.getScriptProperties().getProperty('REPORT_TAB_NAME') || 'Report';
  },

  get CONFIG_TAB() {
    return PropertiesService.getScriptProperties().getProperty('CONFIG_TAB_NAME') || 'Config';
  },

  // ── Email ─────────────────────────────────────────────────────────────────
  get RECIPIENTS() {
    const raw = PropertiesService.getScriptProperties().getProperty('EMAIL_RECIPIENTS') || '';
    return raw.split(',').map(e => e.trim()).filter(Boolean);
  },

  // ── Report ────────────────────────────────────────────────────────────────
  REPORT_TITLE: 'F1 Analytics — Weekly Performance Report',

  /**
   * Validates all required properties are present.
   * Call this at the start of runWeeklyReport() to fail fast.
   */
  validate() {
    const required = ['GCP_PROJECT_ID', 'GEMINI_API_KEY'];
    const props = PropertiesService.getScriptProperties().getProperties();
    const missing = required.filter(k => !props[k]);
    if (missing.length > 0) {
      throw new Error(`Missing required Script Properties: ${missing.join(', ')}. See Config.js for setup.`);
    }
    Logger.log('✅ Config validated. Project: %s | Dataset: %s', this.PROJECT_ID, this.BQ_DATASET);
  }
};
