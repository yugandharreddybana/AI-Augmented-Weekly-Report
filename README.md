# AI Automated Weekly Report

Automated F1 analytics weekly report built on Google Apps Script + BigQuery + Gemini AI.

**Every Monday at 8am Dublin time:**
1. Queries 7 BigQuery mart tables
2. Writes formatted data to Google Sheets
3. Sends the data to Gemini 1.5 Flash for AI narrative generation
4. Exports the sheet as a PDF
5. Emails an HTML report + PDF to any recipient

---

## Stack

Google Apps Script (no server needed) · BigQuery REST API · Gemini 1.5 Flash · Google Sheets · Gmail

---

## Setup (9 steps, ~30 minutes)

### Step 1 — Get your Gemini API key
1. Go to [aistudio.google.com](https://aistudio.google.com)
2. Click **Get API Key** → **Create API key**
3. Copy the key — you'll need it in Step 3

### Step 2 — Create the Google Sheet
1. Go to [sheets.google.com](https://sheets.google.com)
2. Create a new blank spreadsheet
3. Name it: `F1 Weekly Report`
4. Copy the Sheet ID from the URL:
   `https://docs.google.com/spreadsheets/d/**SHEET_ID**/edit`

### Step 3 — Open Apps Script
1. In your Google Sheet: **Extensions → Apps Script**
2. Delete all default code in `Code.gs`
3. You'll now create 7 script files (one per `.js` file in `src/`)

### Step 4 — Create the script files
For each file in the `src/` folder:
1. Click **+** next to Files → **Script**
2. Name it exactly as shown (without `.js`)
3. Paste the full contents of that file
4. Click **Save (Ctrl+S)**

Create these 7 files in order:
- `Config` ← paste `src/Config.js`
- `Main` ← paste `src/Main.js`
- `BigQueryService` ← paste `src/BigQueryService.js`
- `SheetService` ← paste `src/SheetService.js`
- `GeminiService` ← paste `src/GeminiService.js`
- `PdfService` ← paste `src/PdfService.js`
- `EmailService` ← paste `src/EmailService.js`

### Step 5 — Set Script Properties
For security, this tool uses Apps Script Properties rather than hardcoded keys.
1. In Apps Script: Click **Project Settings (gear icon)**
2. Scroll to **Script Properties** → **Edit script properties**
3. Add these rows:
   - `GCP_PROJECT_ID` → your Google Cloud project ID
   - `GEMINI_API_KEY` → your key from Step 1
   - `EMAIL_RECIPIENTS` → your email (comma-separated for multiple)
4. Click **Save script properties**

### Step 6 — Enable BigQuery API
1. Go to [console.cloud.google.com](https://console.cloud.google.com)
2. Search **BigQuery API** → Enable it
3. Go to **IAM** → confirm your Google account has `bigquery.dataViewer` role

### Step 7 — Authorise the script
1. In Apps Script editor: look at the top toolbar (near the **Run** button).
2. Select `onOpen` from the dropdown list.
3. Click **Run**.
4. A popup will appear: Click **Review permissions** → select your Google account.
5. Click **Advanced** → **Go to F1 Weekly Report (unsafe)** → **Allow**.
6. **Important:** Running `onOpen` manually adds the menu to your spreadsheet. Switch back to your Google Sheet tab to see it!

### Step 8 — Test everything
Follow the checklist in `tests/manual-test-checklist.md`:
1. Extensions → AI Report → **Test BigQuery Connection**
2. Extensions → AI Report → **Test Gemini AI**
3. Extensions → AI Report → **Run Full Report Now**
4. Check your email inbox

### Step 9 — Set up the weekly trigger
1. Extensions → AI Report → **Setup Weekly Trigger**
2. Confirm: runs every Monday 8am Dublin time
3. Done ✅

---

## File Structure

```
ai-weekly-reporting-tool/
├── src/
│   ├── Config.js           Central config (keys, project ID, email)
│   ├── Main.js             Menu, orchestrator, trigger setup
│   ├── BigQueryService.js  7 BQ queries via REST API
│   ├── SheetService.js     Writes formatted tables to Sheets
│   ├── GeminiService.js    Gemini API call + prompt builder
│   ├── PdfService.js       Exports sheet as PDF
│   └── EmailService.js     HTML email + attachment
├── docs/
│   ├── architecture.md     System design diagram
│   └── prompt-design.md    How the Gemini prompt works
├── tests/
│   └── manual-test-checklist.md
├── appsscript.json         OAuth scopes
├── .clasp.json             For clasp CLI deployment (optional)
└── README.md               This file
```

---


