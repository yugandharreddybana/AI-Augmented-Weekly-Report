# Manual Test Checklist

Run through this before setting up the weekly trigger.

## Step 1: BigQuery Connection
- [ ] Open the Google Sheet → Extensions > AI Report > Test BigQuery Connection
- [ ] Expected: Alert shows "Connection successful! fct_race_results has X rows"
- [ ] If fail: Check GCP_PROJECT_ID in Config.js. Check BQ_LOCATION (EU vs US).

## Step 2: Gemini Connection
- [ ] Extensions > AI Report > Test Gemini AI
- [ ] Expected: Alert shows "Gemini connection successful."
- [ ] If fail: Check GEMINI_API_KEY in Config.js. Check key is active at aistudio.google.com.

## Step 3: Full Report (Dry Run)
- [ ] Extensions > AI Report > Run Full Report Now
- [ ] Expected: Takes ~20–30 seconds. Alert says "Report Sent!"
- [ ] Check email inbox for HTML email with PDF attachment
- [ ] Open the Google Sheet — verify all 7 sections are populated
- [ ] Open the PDF — verify layout is readable (A4 landscape)

## Step 4: Verify AI Narrative
- [ ] Email body contains non-empty AI narrative text
- [ ] PDF bottom section contains "AI-GENERATED WEEKLY NARRATIVE"
- [ ] Narrative references real numbers from the data (not generic text)

## Step 5: Set Weekly Trigger
- [ ] Extensions > AI Report > Setup Weekly Trigger
- [ ] Expected: Alert confirms "Weekly report will run every Monday at 8:00"
- [ ] Verify in Apps Script dashboard: Triggers tab shows 1 trigger

## Common Issues

| Issue | Fix |
|-------|-----|
| "Exception: Access denied" | Re-run auth: Extensions > Apps Script > Run any function manually to re-auth |
| BigQuery "not found" error | Double-check GCP_PROJECT_ID matches exactly |
| Empty PDF attachment | Increase `Utilities.sleep()` in PdfService.js to 3000 |
| Gemini 400 error | Check API key is valid and has Gemini API enabled in GCP console |
| Email not received | Check spam folder. Verify RECIPIENT_EMAIL in Config.js. |
