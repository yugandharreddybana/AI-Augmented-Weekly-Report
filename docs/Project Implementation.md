Project Deep-Dive: AI Automated Weekly F1 Reporting Tool
This document provides a comprehensive, step-by-step explanation of the repository's architecture, implementation details, and the "why" behind every technical decision. Use this to master the project for interviews or future extensions.

1. Project Concept & Value Proposition
The Goal: Automatically generate a high-level performance report for Formula 1 stakeholders every Monday morning. The "Why": Most analytics platforms require a user to log in. This tool is proactive—it uses AI to summarize millions of rows of data into a 3-paragraph executive summary delivered directly to their inbox as a PDF.

2. The Tech Stack (The "How")
Orchestration: Google Apps Script (Serverless, $0 cost).
Data Warehouse: BigQuery (Handling massive F1 datasets).
AI Engine: Gemini 1.5 Flash (Generative narrative summary).
Storage/Output: Google Sheets & Google Drive (PDF generation).
Communication: Gmail API (Automated distribution).
3. High-Level Data Flow
Trigger: A time-based trigger fires every Monday at 8 AM.
Ingest: BigQueryService runs SQL queries via the REST API to fetch KPIs.
Format: SheetService writes this raw data into a human-readable Google Sheet.
Enrich: GeminiService sends the data summary to Gemini AI to generate a narrative.
Finalize: PdfService exports the formatted sheet as a PDF.
Deliver: EmailService sends an HTML email with the PDF attached.
4. File-by-File Breakdown
Config.js
Role: Centralized configuration and Security.
Key Decision: Uses PropertiesService instead of hardcoding tokens. This is a Security First approach, ensuring your API keys aren't visible in the code if you share the repository.
Main.js
Role: The entry point (Controller).
Key Features:
onOpen(): Custom UI menu for better user experience.
runFullReportNow(): The sequence runner. It implements a Try/Catch block around the entire flow, ensuring that if any step fails, the user gets an error notification.
BigQueryService.js
Role: Data Engineering.
Key Technical Detail: Instead of a simple query, it implements Job Polling. It starts a BigQuery job, waits for it to complete (polling every 2 seconds), and then parses the results into JSON. This is how you handle large datasets without timing out.
SheetService.js
Role: UI/UX & Formatting.
Key Features: It doesn't just write and dump data. It uses Google Sheets as a templating engine. It styles headers, alternating row colors, and merges cells programmatically to ensure the output looks professional.
GeminiService.js
Role: AI & Narrative.
Prompt Engineering: Uses a carefully structured prompt that forces Gemini to act as a "data analyst." It includes Few-Shot Prompting and safety fallbacks. If the AI fails, it uses a template to ensure the report isn't blank.
PdfService.js
Role: Document Generation.
Advanced Technique: It generates a custom Export URL for Google Sheets. This allows you to control the PDF layout (landscape vs portrait, hiding gridlines, fitting to page width) using URL parameters.
EmailService.js
Role: Distribution.
HTML Templating: It dynamically builds an HTML email body that includes a "preview" of the constructor standings. This encourages the user to open the attached PDF for more details.
5. Step-by-Step Implementation Lifecycle
Phase 1: Data Preparation
Standardize the raw F1 data into "Mart" tables in BigQuery for performance.
Verify connectivity using the Google Cloud IAM roles.
Phase 2: Orchestration Logic
Build the core services (BigQueryService first, as everything depends on data).
Implement the "Controller" (Main.js) to link them together.
Phase 3: Security & Polish
Move all hardcoded strings and keys to PropertiesService.
Build the UI Menu to make the tool accessible to non-technical users.
Phase 4: Automation
Set up the Time-Based Trigger. This transitions the tool from a "manual script" to a "production application."