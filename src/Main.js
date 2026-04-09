/**
 * Main.js
 * The core orchestrator for the AI Weekly Reporting Tool.
 * Handles the custom menu, manual triggers, and coordination between services.
 */

/**
 * Creates a custom "AI Report" menu in the Google Sheet UI.
 * Fired automatically when the spreadsheet is opened.
 */
function onOpen() {
  const ui = SpreadsheetApp.getUi();
  ui.createMenu('AI Report')
    .addItem('Test BigQuery Connection', 'testBigQueryConnection')
    .addItem('Test Gemini AI', 'testGeminiAi')
    .addSeparator()
    .addItem('Run Full Report Now', 'runFullReportNow')
    .addItem('Setup Weekly Trigger', 'setupWeeklyTrigger')
    .addToUi();
}

/**
 * Orchestrates the full reporting pipeline:
 * 1. Fetch data from BigQuery
 * 2. Format and write to Google Sheets
 * 3. Generate AI narrative via Gemini
 * 4. Export as PDF
 * 5. Email to distribution list
 */
function runFullReportNow() {
  const ui = SpreadsheetApp.getUi();
  
  try {
    Config.validate();
    
    Logger.log('🚀 Starting Full Report Generation...');
    
    // 1. Fetch Data
    const kpis = BigQueryService.fetchKpiSummary();
    const constructors = BigQueryService.fetchConstructorStandings();
    const drivers = BigQueryService.fetchDriverLeaderboard();
    
    // 2. Populate Sheet
    SheetService.populateReport(kpis, constructors, drivers);
    
    // 3. Generate and Populate AI Narrative
    const narrative = GeminiService.generateNarrative(kpis, constructors, drivers);
    SheetService.populateNarrative(narrative);
    
    // 4. Export to PDF
    const pdfBlob = PdfService.exportReportAsPdf();
    
    // 5. Email Report
    EmailService.sendReport(pdfBlob, kpis, constructors);
    
    Logger.log('✅ Full Report Sent!');
    if (ui) ui.alert('Report successfully generated and sent!');
    
  } catch (e) {
    Logger.log('❌ CRITICAL ERROR in runFullReportNow: %s', e.stack);
    EmailService.sendErrorNotification(e);
    if (ui) ui.alert('Report Failed: ' + e.message);
  }
}

/**
 * Sets up a time-driven trigger to run the report every Monday at 8 AM.
 * Deletes any existing triggers first to avoid duplicates.
 */
function setupWeeklyTrigger() {
  const functionName = 'runFullReportNow';
  const triggers = ScriptApp.getProjectTriggers();
  
  // Clean up existing triggers for this function
  triggers.forEach(t => {
    if (t.getHandlerFunction() === functionName) {
      ScriptApp.deleteTrigger(t);
    }
  });

  // Create new weekly trigger (Monday 8am Dublin uses local time of the script owner)
  ScriptApp.newTrigger(functionName)
    .timeBased()
    .onWeekDay(ScriptApp.WeekDay.MONDAY)
    .atHour(8)
    .create();
  
  const msg = 'Weekly report trigger successfully scheduled: Mondays at 8:00 AM.';
  Logger.log('✅ %s', msg);
  if (SpreadsheetApp.getUi()) {
    SpreadsheetApp.getUi().alert(msg);
  }
}

/**
 * Manual test: Verifies BigQuery connectivity and retrieves basic stats.
 */
function testBigQueryConnection() {
  const ui = SpreadsheetApp.getUi();
  try {
    Config.validate();
    const kpis = BigQueryService.fetchKpiSummary();
    const msg = `Connection successful! Latest season found: ${kpis.latest_season || 'Unknown'}. All-time leader: ${kpis.all_time_wins_leader || 'N/A'}.`;
    Logger.log('✅ %s', msg);
    if (ui) ui.alert(msg);
  } catch (e) {
    const errorMsg = 'BigQuery Test Failed: ' + e.message;
    Logger.log('❌ %s', errorMsg);
    if (ui) ui.alert(errorMsg);
  }
}

/**
 * Manual test: Verifies Gemini API connectivity with a dummy prompt.
 */
function testGeminiAi() {
  const ui = SpreadsheetApp.getUi();
  try {
    Config.validate();
    // Use the service's own method but with empty data to test connection
    const narrative = GeminiService.generateNarrative({}, [], []);
    if (narrative && narrative.length > 50) {
      const msg = 'Gemini connection successful. Test narrative generated correctly.';
      Logger.log('✅ %s', msg);
      if (ui) ui.alert(msg);
    } else {
      throw new Error('Gemini returned an empty or insufficient response.');
    }
  } catch (e) {
    const errorMsg = 'Gemini Test Failed: ' + e.message;
    Logger.log('❌ %s', errorMsg);
    if (ui) ui.alert(errorMsg);
  }
}
