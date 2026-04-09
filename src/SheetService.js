/**
 * SheetService.js
 * Handles all Google Sheets read/write operations:
 *   - Finding or creating the report spreadsheet
 *   - Populating the Report tab with KPIs, tables, and charts
 *   - Writing the AI narrative section
 *   - Reading config from the Config tab
 */

const SheetService = {

  /**
   * Returns the report spreadsheet, creating it if it doesn't exist.
   * The spreadsheet ID is cached in Script Properties so subsequent
   * runs find it instantly rather than searching Drive.
   *
   * @returns {GoogleAppsScript.Spreadsheet.Spreadsheet}
   */
  getOrCreateSpreadsheet() {
    const cached = PropertiesService.getScriptProperties().getProperty('REPORT_SPREADSHEET_ID');
    if (cached) {
      try {
        return SpreadsheetApp.openById(cached);
      } catch (e) {
        Logger.log('Cached spreadsheet not found, will recreate.');
        PropertiesService.getScriptProperties().deleteProperty('REPORT_SPREADSHEET_ID');
      }
    }

    const ss = SpreadsheetApp.create(Config.SHEET_NAME);
    PropertiesService.getScriptProperties().setProperty('REPORT_SPREADSHEET_ID', ss.getId());
    Logger.log('Created new spreadsheet: %s', ss.getUrl());

    // Set up the Config tab for editable email recipients
    this._ensureConfigTab(ss);
    return ss;
  },

  /**
   * Creates or refreshes the Config tab with editable settings.
   */
  _ensureConfigTab(ss) {
    let tab = ss.getSheetByName(Config.CONFIG_TAB);
    if (!tab) {
      tab = ss.insertSheet(Config.CONFIG_TAB);
    }
    tab.clearContents();
    const headers = [['Setting', 'Value', 'Notes']];
    const settings = [
      ['email_recipients', Session.getActiveUser().getEmail(), 'Comma-separated emails'],
      ['report_title', Config.REPORT_TITLE, 'Title shown in the report header'],
      ['include_driver_table', 'TRUE', 'TRUE or FALSE'],
      ['include_constructor_table', 'TRUE', 'TRUE or FALSE'],
    ];
    tab.getRange(1, 1, 1, 3).setValues(headers).setFontWeight('bold').setBackground('#1a1a2e').setFontColor('#ffffff');
    tab.getRange(2, 1, settings.length, 3).setValues(settings);
    tab.setColumnWidth(1, 200).setColumnWidth(2, 300).setColumnWidth(3, 250);
  },

  /**
   * Reads a setting from the Config tab.
   * Falls back to the provided default if the row doesn't exist.
   */
  getConfigValue(key, fallback = '') {
    const ss = this.getOrCreateSpreadsheet();
    const tab = ss.getSheetByName(Config.CONFIG_TAB);
    if (!tab) return fallback;
    const data = tab.getDataRange().getValues();
    for (let i = 1; i < data.length; i++) {
      if (data[i][0] === key) return data[i][1] || fallback;
    }
    return fallback;
  },

  /**
   * Populates the Report tab with current metrics.
   * Clears the tab first, then writes: header, KPIs, constructor
   * standings table, driver leaderboard, and leaves space for the
   * AI narrative section (populated later by SheetService.populateNarrative).
   *
   * @param {Object} kpis        - from BigQueryService.fetchKpiSummary()
   * @param {Array}  constructors - from BigQueryService.fetchConstructorStandings()
   * @param {Array}  drivers      - from BigQueryService.fetchDriverLeaderboard()
   * @returns {GoogleAppsScript.Spreadsheet.Sheet} the Report sheet
   */
  populateReport(kpis, constructors, drivers) {
    const ss = this.getOrCreateSpreadsheet();
    let tab = ss.getSheetByName(Config.REPORT_TAB);
    if (!tab) tab = ss.insertSheet(Config.REPORT_TAB, 0);
    tab.clearContents();
    tab.clearFormats();

    let row = 1;

    // ── Header ──────────────────────────────────────────────────────────────
    const title = this.getConfigValue('report_title', Config.REPORT_TITLE);
    tab.getRange(row, 1, 1, 6).merge()
      .setValue(title)
      .setFontSize(18).setFontWeight('bold')
      .setBackground('#0f0f1a').setFontColor('#e8002d')
      .setHorizontalAlignment('center');
    row++;

    tab.getRange(row, 1, 1, 6).merge()
      .setValue(`Generated: ${new Date().toLocaleString('en-IE', { timeZone: 'Europe/Dublin' })}  |  Season: ${kpis.latest_season || '—'}`)
      .setFontSize(10).setFontColor('#666666')
      .setHorizontalAlignment('center').setBackground('#1a1a2e');
    row += 2;

    // ── KPI Scorecards ───────────────────────────────────────────────────────
    tab.getRange(row, 1, 1, 6).merge()
      .setValue('KEY PERFORMANCE INDICATORS')
      .setFontWeight('bold').setFontSize(12)
      .setBackground('#1a1a2e').setFontColor('#ffffff');
    row++;

    const kpiHeaders = [['Metric', 'Value', '', 'Metric', 'Value', '']];
    tab.getRange(row, 1, 1, 6).setValues(kpiHeaders).setFontWeight('bold')
      .setBackground('#e8002d').setFontColor('#ffffff');
    row++;

    const kpiRows = [
      ['Latest Season', kpis.latest_season || '—', '', 'Total Seasons', kpis.total_seasons || '—', ''],
      ['Total Drivers (all time)', kpis.total_drivers || '—', '', 'Races This Season', kpis.races_this_season || '—', ''],
      ['All-Time Wins Leader', kpis.all_time_wins_leader || '—', '', 'Total Wins (leader)', kpis.all_time_max_wins || '—', ''],
    ];
    tab.getRange(row, 1, kpiRows.length, 6).setValues(kpiRows);
    kpiRows.forEach((_, i) => {
      const bg = (i % 2 === 0) ? '#f8f8f8' : '#ffffff';
      tab.getRange(row + i, 1, 1, 6).setBackground(bg);
    });
    row += kpiRows.length + 2;

    // ── Constructor Standings ─────────────────────────────────────────────────
    if (this.getConfigValue('include_constructor_table', 'TRUE') === 'TRUE') {
      tab.getRange(row, 1, 1, 6).merge()
        .setValue(`CONSTRUCTOR CHAMPIONSHIP STANDINGS — Season ${kpis.latest_season || ''}`)
        .setFontWeight('bold').setFontSize(12)
        .setBackground('#1a1a2e').setFontColor('#ffffff');
      row++;

      const cHeaders = [['Pos', 'Constructor', 'Points', 'Wins', 'Podiums', 'Dominance %']];
      tab.getRange(row, 1, 1, 6).setValues(cHeaders)
        .setFontWeight('bold').setBackground('#e8002d').setFontColor('#ffffff');
      row++;

      if (constructors.length > 0) {
        const cRows = constructors.map(c => [
          c.championship_position,
          c.constructor_name,
          c.total_points,
          c.wins,
          c.podiums,
          c.dominance_pct
        ]);
        tab.getRange(row, 1, cRows.length, 6).setValues(cRows);
        cRows.forEach((_, i) => {
          const bg = (i % 2 === 0) ? '#f8f8f8' : '#ffffff';
          tab.getRange(row + i, 1, 1, 6).setBackground(bg);
        });
        row += cRows.length;
      }
      row += 2;
    }

    // ── Driver Leaderboard ────────────────────────────────────────────────────
    if (this.getConfigValue('include_driver_table', 'TRUE') === 'TRUE') {
      tab.getRange(row, 1, 1, 6).merge()
        .setValue('ALL-TIME DRIVER LEADERBOARD (Top 20 by Wins)')
        .setFontWeight('bold').setFontSize(12)
        .setBackground('#1a1a2e').setFontColor('#ffffff');
      row++;

      const dHeaders = [['Driver', 'Nationality', 'Wins', 'Podiums', 'Championships', 'Win Rate %']];
      tab.getRange(row, 1, 1, 6).setValues(dHeaders)
        .setFontWeight('bold').setBackground('#e8002d').setFontColor('#ffffff');
      row++;

      if (drivers.length > 0) {
        const dRows = drivers.map(d => [
          d.full_name,
          d.nationality,
          d.total_wins,
          d.total_podiums,
          d.championships_won,
          d.win_rate_pct
        ]);
        tab.getRange(row, 1, dRows.length, 6).setValues(dRows);
        dRows.forEach((r, i) => {
          const bg = (i % 2 === 0) ? '#f8f8f8' : '#ffffff';
          tab.getRange(row + i, 1, 1, 6).setBackground(bg);
          // Highlight champion rows gold
          if (parseInt(r[4]) >= 3) {
            tab.getRange(row + i, 5, 1, 1).setFontWeight('bold').setFontColor('#b8860b');
          }
        });
        row += dRows.length;
      }
      row += 2;
    }

    // ── AI Narrative placeholder ───────────────────────────────────────────────
    tab.getRange(row, 1, 1, 6).merge()
      .setValue('AI-GENERATED PERFORMANCE NARRATIVE')
      .setFontWeight('bold').setFontSize(12)
      .setBackground('#1a1a2e').setFontColor('#ffffff');
    row++;

    tab.getRange(row, 1, 1, 6).merge()
      .setValue('Generating narrative via Gemini API...')
      .setFontColor('#999999').setFontStyle('italic');

    // Store the narrative row in cache so populateNarrative can find it
    PropertiesService.getScriptProperties().setProperty('NARRATIVE_ROW', String(row));

    // Column widths
    tab.setColumnWidth(1, 200);
    tab.setColumnWidth(2, 180);
    tab.setColumnWidths(3, 4, 100);

    SpreadsheetApp.flush();
    Logger.log('✅ Report tab populated. %d constructor rows, %d driver rows.', constructors.length, drivers.length);
    return tab;
  },

  /**
   * Writes the Gemini-generated narrative text into the AI section
   * of the Report tab, replacing the placeholder.
   *
   * @param {string} narrativeText
   */
  populateNarrative(narrativeText) {
    const ss = this.getOrCreateSpreadsheet();
    const tab = ss.getSheetByName(Config.REPORT_TAB);
    if (!tab) return;

    const narrativeRow = parseInt(
      PropertiesService.getScriptProperties().getProperty('NARRATIVE_ROW') || '50'
    );

    tab.getRange(narrativeRow, 1, 1, 6).merge()
      .setValue(narrativeText)
      .setFontColor('#222222')
      .setFontStyle('normal')
      .setWrap(true);

    // Auto-resize the row to fit the text
    tab.setRowHeight(narrativeRow, Math.max(200, Math.ceil(narrativeText.length / 8) * 15));
    SpreadsheetApp.flush();
    Logger.log('✅ Narrative written to row %d (%d chars).', narrativeRow, narrativeText.length);
  }
};
