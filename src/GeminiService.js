/**
 * GeminiService.js
 * Calls the Gemini 1.5 Flash API to generate a written narrative
 * summary of the F1 performance data.
 *
 * The prompt is carefully structured so the output is:
 *  - Executive-level English (concise, specific, numbered)
 *  - Always references real numbers from the input data
 *  - Never hallucinates — only describes what the data contains
 *  - Formatted as plain paragraphs (no markdown headers)
 */

const GeminiService = {

  /**
   * Generates a 3-paragraph executive narrative summary.
   *
   * @param {Object} kpis          - KPI summary row from BigQuery
   * @param {Array}  constructors  - constructor standings rows
   * @param {Array}  drivers       - driver leaderboard rows
   * @returns {string} narrative text (plain paragraphs, ~250-350 words)
   */
  generateNarrative(kpis, constructors, drivers) {
    const prompt = this._buildPrompt(kpis, constructors, drivers);

    const payload = {
      contents: [{
        parts: [{ text: prompt }]
      }],
      generationConfig: {
        temperature: 0.4,
        maxOutputTokens: 600,
        topP: 0.85
      },
      safetySettings: [
        { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_NONE' },
        { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_NONE' }
      ]
    };

    const url = `${Config.GEMINI_ENDPOINT}?key=${Config.GEMINI_API_KEY}`;
    const options = {
      method: 'POST',
      contentType: 'application/json',
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    };

    let response;
    try {
      response = UrlFetchApp.fetch(url, options);
    } catch (e) {
      Logger.log('Gemini API call failed: %s', e.message);
      return this._fallbackNarrative(kpis, constructors, drivers);
    }

    const code = response.getResponseCode();
    if (code !== 200) {
      Logger.log('Gemini returned HTTP %d: %s', code, response.getContentText().substring(0, 200));
      return this._fallbackNarrative(kpis, constructors, drivers);
    }

    let result;
    try {
      result = JSON.parse(response.getContentText());
    } catch (e) {
      return this._fallbackNarrative(kpis, constructors, drivers);
    }

    const text = result?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      Logger.log('Gemini response had no text: %s', JSON.stringify(result).substring(0, 300));
      return this._fallbackNarrative(kpis, constructors, drivers);
    }

    Logger.log('✅ Gemini narrative generated (%d chars).', text.length);
    return text.trim();
  },

  /**
   * Builds the structured prompt from live data.
   * Keeping the data inline ensures Gemini anchors its output to
   * real numbers rather than general F1 knowledge.
   */
  _buildPrompt(kpis, constructors, drivers) {
    const top5Constructors = (constructors || []).slice(0, 5)
      .map((c, i) => `${i + 1}. ${c.constructor_name}: ${c.total_points} pts, ${c.wins} wins, ${c.dominance_pct}% share`)
      .join('\n');

    const top5Drivers = (drivers || []).slice(0, 5)
      .map((d, i) => `${i + 1}. ${d.full_name} (${d.nationality}): ${d.total_wins} wins, ${d.championships_won} championships, ${d.win_rate_pct}% win rate`)
      .join('\n');

    return `You are a Formula 1 data analyst writing a weekly performance briefing for a team of sports analytics professionals.

Your task is to write exactly 3 short paragraphs (4–5 sentences each) summarising the following F1 dataset metrics. Be specific, quote numbers, and draw clear conclusions from the data. Write in plain prose — no bullet points, no markdown headers, no bold text.

REPORT DATE: ${new Date().toDateString()}
LATEST SEASON IN DATA: ${kpis.latest_season || 'N/A'}
TOTAL SEASONS COVERED: ${kpis.total_seasons || 'N/A'}
TOTAL DRIVERS IN DATASET: ${kpis.total_drivers || 'N/A'}
ALL-TIME WINS LEADER: ${kpis.all_time_wins_leader || 'N/A'} (${kpis.all_time_max_wins || 'N/A'} wins)

CONSTRUCTOR STANDINGS (${kpis.latest_season || 'latest season'}):
${top5Constructors || 'No data available'}

ALL-TIME DRIVER LEADERBOARD (top 5 by wins):
${top5Drivers || 'No data available'}

PARAGRAPH 1 — Constructor dominance: Summarise this season's constructor standings. Who leads, by how much, and what does the dominance percentage reveal about the competitive spread?

PARAGRAPH 2 — Driver greatness: Analyse the all-time driver leaderboard. Who stands apart, and what do the win rate and championship count reveal beyond raw win totals?

PARAGRAPH 3 — Historical context and insight: Place the current season in historical context. What era pattern does this reflect, and what single analytical insight is most worth highlighting for a technical audience?

Write only the 3 paragraphs. No introduction. No sign-off.`;
  },

  /**
   * Fallback narrative used when the API call fails.
   * Never surfaces an error to the report — always returns useful text.
   */
  _fallbackNarrative(kpis, constructors, drivers) {
    const leader = constructors?.[0];
    const topDriver = drivers?.[0];
    return [
      `For the ${kpis.latest_season || 'current'} season, ${leader ? leader.constructor_name + ' leads the Constructor Championship with ' + leader.total_points + ' points and ' + leader.wins + ' race wins' : 'constructor standings are being compiled'}. This report covers ${kpis.total_seasons || 'multiple'} seasons of F1 data across ${kpis.total_drivers || 'hundreds of'} drivers in the historical dataset.`,
      `${topDriver ? topDriver.full_name + ' heads the all-time leaderboard with ' + topDriver.total_wins + ' career wins and ' + topDriver.championships_won + ' World Championships, achieving a ' + topDriver.win_rate_pct + '% win rate across ' + topDriver.total_races + ' race starts.' : 'Driver career statistics are available in the table above.'}`,
      `Note: AI narrative generation was unavailable this cycle. The tables above contain the full data. A manually reviewed narrative can be added to this section before distribution.`
    ].join('\n\n');
  }
};
