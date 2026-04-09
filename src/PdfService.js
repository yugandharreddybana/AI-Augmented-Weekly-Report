/**
 * PdfService.js
 * Exports the Report tab of the spreadsheet as a PDF blob.
 * Uses the Google Sheets export URL with parameters to control
 * the PDF layout (A4, portrait, no gridlines).
 */

const PdfService = {

  /**
   * Exports the Report tab as a PDF and returns it as a Blob.
   * The blob is named with the current date for easy archiving.
   *
   * @returns {GoogleAppsScript.Base.Blob}
   */
  exportReportAsPdf() {
    const ss = SheetService.getOrCreateSpreadsheet();
    const tab = ss.getSheetByName(Config.REPORT_TAB);
    if (!tab) throw new Error('Report tab not found. Run populateReport first.');

    const sheetId = tab.getSheetId();
    const ssId = ss.getId();

    // Build the Sheets export URL with layout parameters
    const exportUrl = `https://docs.google.com/spreadsheets/d/${ssId}/export` +
      `?format=pdf` +
      `&size=A4` +
      `&portrait=true` +
      `&fitw=true` +
      `&sheetnames=false` +
      `&printtitle=false` +
      `&pagenumbers=false` +
      `&gridlines=false` +
      `&fzr=false` +
      `&gid=${sheetId}`;

    const token = ScriptApp.getOAuthToken();
    const response = UrlFetchApp.fetch(exportUrl, {
      headers: { Authorization: `Bearer ${token}` },
      muteHttpExceptions: true
    });

    if (response.getResponseCode() !== 200) {
      throw new Error(`PDF export failed with HTTP ${response.getResponseCode()}`);
    }

    const dateStr = Utilities.formatDate(new Date(), 'Europe/Dublin', 'yyyy-MM-dd');
    const fileName = `F1-Weekly-Report-${dateStr}.pdf`;

    const pdfBlob = response.getBlob().setName(fileName);
    Logger.log('✅ PDF exported: %s (%d bytes)', fileName, pdfBlob.getBytes().length);

    // Archive a copy in Drive root (optional — comment out if not needed)
    DriveApp.createFile(pdfBlob);
    Logger.log('   Archived copy saved to Google Drive.');

    return pdfBlob;
  }
};
