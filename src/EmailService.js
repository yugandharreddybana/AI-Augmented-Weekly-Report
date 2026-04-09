/**
 * EmailService.js
 * Sends the weekly report PDF to the configured distribution list.
 * Falls back to the script owner's email if no recipients are configured.
 *
 * The email body is HTML-formatted for readability in Gmail.
 * The PDF is attached.
 */

const EmailService = {

  /**
   * Sends the report email with the PDF attached.
   *
   * @param {GoogleAppsScript.Base.Blob} pdfBlob - the report PDF
   * @param {Object} kpis - KPI summary for the email body preview
   * @param {Array}  constructors - top constructor data for the preview
   */
  sendReport(pdfBlob, kpis, constructors) {
    // Determine recipients
    let recipients = Config.RECIPIENTS;
    if (recipients.length === 0) {
      // Fall back to reading from the Config sheet
      const sheetRecipients = SheetService.getConfigValue('email_recipients', '');
      recipients = sheetRecipients
        ? sheetRecipients.split(',').map(e => e.trim()).filter(Boolean)
        : [Session.getActiveUser().getEmail()];
    }

    if (recipients.length === 0) {
      Logger.log('⚠️ No email recipients configured. Report not sent.');
      return;
    }

    const dateStr = Utilities.formatDate(new Date(), 'Europe/Dublin', 'dd MMM yyyy');
    const subject = `${Config.REPORT_TITLE} — ${dateStr}`;
    const body = this._buildEmailBody(kpis, constructors, dateStr);

    // Send to each recipient (or use comma-joined for bulk send)
    GmailApp.sendEmail(
      recipients.join(','),
      subject,
      'This report requires an HTML-capable email client.',
      {
        htmlBody: body,
        attachments: [pdfBlob],
        name: 'F1 Analytics Bot'
      }
    );

    Logger.log('✅ Email sent to: %s', recipients.join(', '));
  },

  /**
   * Sends an error notification email when the report run fails.
   *
   * @param {Error} error
   */
  sendErrorNotification(error) {
    const owner = Session.getActiveUser().getEmail();
    if (!owner) return;

    GmailApp.sendEmail(owner,
      '⚠️ F1 Weekly Report — Run Failed',
      '',
      {
        htmlBody: `
          <h2 style="color:#cc0000">Weekly Report Generation Failed</h2>
          <p><strong>Time:</strong> ${new Date().toLocaleString('en-IE')}</p>
          <p><strong>Error:</strong></p>
          <pre style="background:#f4f4f4;padding:12px;border-radius:4px">${error.stack || error.message}</pre>
          <p>Check the Apps Script execution log for details:<br>
          <a href="https://script.google.com">script.google.com</a></p>
        `,
        name: 'F1 Analytics Bot'
      }
    );
  },

  /**
   * Builds the HTML email body with an inline preview of the top standings.
   */
  _buildEmailBody(kpis, constructors, dateStr) {
    const leader = constructors?.[0];
    const tableRows = (constructors || []).slice(0, 5)
      .map(c => `
        <tr style="background:${c.championship_position == 1 ? '#fff0f0' : 'transparent'}">
          <td style="padding:6px 10px;border-bottom:1px solid #eee">${c.championship_position}</td>
          <td style="padding:6px 10px;border-bottom:1px solid #eee;font-weight:${c.championship_position == 1 ? 'bold' : 'normal'}">${c.constructor_name}</td>
          <td style="padding:6px 10px;border-bottom:1px solid #eee;text-align:right">${c.total_points}</td>
          <td style="padding:6px 10px;border-bottom:1px solid #eee;text-align:right">${c.wins}</td>
          <td style="padding:6px 10px;border-bottom:1px solid #eee;text-align:right">${c.dominance_pct}%</td>
        </tr>`)
      .join('');

    return `
<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"></head>
<body style="font-family:Arial,sans-serif;max-width:680px;margin:0 auto;color:#222">

  <div style="background:#0f0f1a;padding:20px 28px;border-radius:8px 8px 0 0">
    <h1 style="color:#e8002d;margin:0;font-size:22px">🏎 F1 Analytics</h1>
    <p style="color:#aaa;margin:4px 0 0">Weekly Performance Report — ${dateStr}</p>
  </div>

  <div style="background:#ffffff;padding:24px 28px;border:1px solid #e0e0e0">

    <h2 style="font-size:15px;color:#333;margin-top:0">Season ${kpis.latest_season || ''} Snapshot</h2>

    ${leader ? `<p style="background:#fff8f8;border-left:4px solid #e8002d;padding:10px 14px;border-radius:0 4px 4px 0">
      <strong>${leader.constructor_name}</strong> leads the ${kpis.latest_season || ''} Constructor Championship
      with <strong>${leader.total_points} points</strong> and <strong>${leader.wins} wins</strong>,
      commanding <strong>${leader.dominance_pct}%</strong> of points awarded this season.
    </p>` : ''}

    <h3 style="font-size:13px;color:#666;text-transform:uppercase;letter-spacing:0.05em">Top 5 Constructors</h3>
    <table style="width:100%;border-collapse:collapse;font-size:13px">
      <thead>
        <tr style="background:#0f0f1a;color:#fff">
          <th style="padding:8px 10px;text-align:left">Pos</th>
          <th style="padding:8px 10px;text-align:left">Constructor</th>
          <th style="padding:8px 10px;text-align:right">Points</th>
          <th style="padding:8px 10px;text-align:right">Wins</th>
          <th style="padding:8px 10px;text-align:right">Share</th>
        </tr>
      </thead>
      <tbody>${tableRows}</tbody>
    </table>

    <p style="font-size:12px;color:#999;margin-top:20px">
      Full report with driver leaderboard and AI narrative attached as PDF.
      Dataset covers ${kpis.total_seasons || '70+'} seasons and ${kpis.total_drivers || '800+'} drivers.
    </p>

  </div>

  <div style="background:#f5f5f5;padding:12px 28px;border-radius:0 0 8px 8px;font-size:11px;color:#aaa">
    Automated report from F1 Analytics Platform · Apps Script + BigQuery + Gemini ·
    <a href="https://script.google.com" style="color:#aaa">Manage schedule</a>
  </div>

</body>
</html>`;
  }
};
