# AI Automated Weekly Report — Architecture

## Overview

```
BigQuery (f1_marts)
       │
       ▼  BigQueryService.js  (REST API via UrlFetchApp)
   Raw Data (7 queries)
       │
       ▼  SheetService.js
   Google Sheet (auto-created, formatted)
       │
       ├──▶  GeminiService.js  ──▶  Gemini 1.5 Flash API  ──▶  AI Narrative
       │
       ▼  PdfService.js
   PDF Export (A4 landscape)
       │
       ▼  EmailService.js  (GmailApp)
   Email to RECIPIENT_EMAIL (HTML body + PDF attachment)
```

## Data Fetched Each Week (7 BigQuery queries)

| Query | Table(s) Used | Rows Returned |
|-------|--------------|---------------|
| Summary stats | fct_race_results | 1 row |
| Top 10 drivers | fct_race_results + dim_driver | 10 rows |
| Top 10 constructors | agg_constructor_season + dim_constructor | 10 rows |
| Recent races | fct_race_results + dim_race + dim_driver + dim_constructor | 10 rows |
| Pit stop stats | fct_pit_stops + dim_driver + dim_race | 10 rows |
| DNF analysis | fct_race_results + stg_status | 10 rows |
| Grid vs finish | fct_race_results + dim_driver | 10 rows |

## Execution Flow

1. Trigger fires (Monday 8am) → `runFullReport()` in Main.js
2. `BigQueryService.fetchAllReportData()` — 7 concurrent-ish queries
3. `SheetService.writeReportToSheet()` — writes formatted tables
4. `GeminiService.generateWeeklyNarrative()` — sends data summary to Gemini
5. `PdfService.exportSheetAsPdf()` — appends narrative, exports PDF
6. `EmailService.sendWeeklyReport()` — HTML email + PDF attachment

## Auth

- BigQuery: OAuth token from `ScriptApp.getOAuthToken()` (no key needed)
- Gemini: REST API key from `CONFIG.GEMINI_API_KEY` (aistudio.google.com)
- Gmail: `GmailApp.sendEmail()` via Apps Script OAuth scope
