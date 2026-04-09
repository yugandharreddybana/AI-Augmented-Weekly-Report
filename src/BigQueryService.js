/**
 * BigQueryService.js
 * Queries the F1 mart tables in BigQuery and returns structured
 * metrics objects ready to be written to the Google Sheet.
 */

const BigQueryService = {

  /**
   * Runs a SQL query synchronously against BigQuery.
   * Polls until the job completes (max 60 seconds).
   * Returns the rows array or throws on error.
   *
   * @param {string} sql
   * @returns {Array<Object>}
   */
  runQuery(sql) {
    const projectId = Config.PROJECT_ID;

    // Start the query job
    const jobConfig = {
      configuration: {
        query: {
          query: sql,
          useLegacySql: false,
          location: 'EU'
        }
      }
    };

    let job;
    try {
      job = BigQuery.Jobs.insert(jobConfig, projectId);
    } catch (e) {
      throw new Error(`BigQuery job insert failed: ${e.message}`);
    }

    const jobId = job.jobReference.jobId;

    // Poll until done
    const maxWaitMs = 60000;
    const pollIntervalMs = 2000;
    const deadline = Date.now() + maxWaitMs;

    while (Date.now() < deadline) {
      const status = BigQuery.Jobs.get(projectId, jobId);
      const state = status.status.state;

      if (state === 'DONE') {
        if (status.status.errorResult) {
          throw new Error(`BigQuery query error: ${status.status.errorResult.message}`);
        }
        break;
      }
      Utilities.sleep(pollIntervalMs);
    }

    // Fetch results
    const result = BigQuery.Jobs.getQueryResults(projectId, jobId, { maxResults: 500 });

    if (!result.rows || result.rows.length === 0) {
      return [];
    }

    const schema = result.schema.fields.map(f => f.name);
    return result.rows.map(row => {
      const obj = {};
      row.f.forEach((cell, i) => {
        obj[schema[i]] = cell.v;
      });
      return obj;
    });
  },

  /**
   * Fetches the latest season's constructor championship standings
   * from agg_constructor_season.
   *
   * @returns {Array<Object>} rows with constructor_name, wins, podiums,
   *   total_points, championship_position, dominance_index
   */
  fetchConstructorStandings() {
    const sql = `
      WITH latest AS (
        SELECT MAX(season) AS max_season
        FROM \`${Config.PROJECT_ID}.${Config.BQ_DATASET}.agg_constructor_season\`
      )
      SELECT
        cs.constructor_name,
        cs.season,
        cs.wins,
        cs.podiums,
        cs.total_points,
        cs.championship_position,
        ROUND(cs.dominance_index * 100, 2) AS dominance_pct,
        cs.races_entered
      FROM \`${Config.PROJECT_ID}.${Config.BQ_DATASET}.agg_constructor_season\` cs
      CROSS JOIN latest l
      WHERE cs.season = l.max_season
      ORDER BY cs.championship_position ASC
      LIMIT 15
    `;
    return this.runQuery(sql);
  },

  /**
   * Fetches top driver career stats from agg_driver_career.
   * Sorted by total wins descending (all-time leaderboard).
   *
   * @returns {Array<Object>}
   */
  fetchDriverLeaderboard() {
    const sql = `
      SELECT
        full_name,
        nationality,
        total_races,
        total_wins,
        total_podiums,
        total_poles,
        championships_won,
        total_points,
        ROUND(win_rate * 100, 2) AS win_rate_pct,
        debut_season,
        last_season
      FROM \`${Config.PROJECT_ID}.${Config.BQ_DATASET}.agg_driver_career\`
      WHERE total_races >= 10
      ORDER BY total_wins DESC
      LIMIT 20
    `;
    return this.runQuery(sql);
  },

  /**
   * Fetches season-by-season constructor points for the top 5
   * most successful constructors — used to build the trend chart.
   *
   * @returns {Array<Object>}
   */
  fetchConstructorTrend() {
    const sql = `
      WITH top_constructors AS (
        SELECT constructor_name
        FROM \`${Config.PROJECT_ID}.${Config.BQ_DATASET}.agg_constructor_season\`
        GROUP BY constructor_name
        ORDER BY SUM(total_points) DESC
        LIMIT 5
      )
      SELECT
        cs.season,
        cs.constructor_name,
        cs.total_points,
        cs.wins,
        cs.championship_position
      FROM \`${Config.PROJECT_ID}.${Config.BQ_DATASET}.agg_constructor_season\` cs
      WHERE cs.constructor_name IN (SELECT constructor_name FROM top_constructors)
        AND cs.season >= 2000
      ORDER BY cs.season, cs.championship_position
    `;
    return this.runQuery(sql);
  },

  /**
   * Returns a single-row summary object with top-level KPIs.
   */
  fetchKpiSummary() {
    const sql = `
      SELECT
        (SELECT COUNT(DISTINCT season) FROM \`${Config.PROJECT_ID}.${Config.BQ_DATASET}.agg_constructor_season\`) AS total_seasons,
        (SELECT COUNT(*) FROM \`${Config.PROJECT_ID}.${Config.BQ_DATASET}.agg_driver_career\` WHERE total_races > 0) AS total_drivers,
        (SELECT SUM(total_races) / 2 FROM \`${Config.PROJECT_ID}.${Config.BQ_DATASET}.agg_constructor_season\` WHERE season = (SELECT MAX(season) FROM \`${Config.PROJECT_ID}.${Config.BQ_DATASET}.agg_constructor_season\`)) AS races_this_season,
        (SELECT MAX(season) FROM \`${Config.PROJECT_ID}.${Config.BQ_DATASET}.agg_constructor_season\`) AS latest_season,
        (SELECT full_name FROM \`${Config.PROJECT_ID}.${Config.BQ_DATASET}.agg_driver_career\` ORDER BY total_wins DESC LIMIT 1) AS all_time_wins_leader,
        (SELECT MAX(total_wins) FROM \`${Config.PROJECT_ID}.${Config.BQ_DATASET}.agg_driver_career\`) AS all_time_max_wins
    `;
    const rows = this.runQuery(sql);
    return rows[0] || {};
  }
};
