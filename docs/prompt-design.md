# Gemini Prompt Design

## Strategy: Structured Input → Structured Output

The prompt injects real BigQuery data directly into the template.
Gemini is instructed to output exactly 6 named sections.

## Why this works well

- **Temperature: 0.3** — keeps output factual and consistent
- **Structured sections** — easy to parse into the email HTML
- **Data-first** — Gemini doesn't hallucinate because real numbers are given
- **Word limit** — 400 words keeps the email scannable

## Prompt structure

```
[Persona]
You are a professional F1 analyst writing a weekly briefing...

[Data block]
SEASON SUMMARY: ...
TOP DRIVERS: ...
TOP CONSTRUCTORS: ...
RECENT RACES: ...
DNF CAUSES: ...
PIT STOPS: ...

[Output instructions]
Write with sections: EXECUTIVE SUMMARY, DRIVER STANDINGS,
CONSTRUCTOR BATTLE, RACE HIGHLIGHTS, RELIABILITY & STRATEGY, KEY INSIGHT
```

## Customisation ideas

1. Change `GEMINI_TEMPERATURE` to 0.7 for a more colourful/punchy style
2. Add `recent_qualifying` data to include commentary on qualifying pace
3. Change the persona line to match your reporting style preference
4. Add a "PREDICTION:" section asking Gemini to forecast next race winner
