// How data moves through the featured projects, drawn on each one's page. Keyed by title.
export const PIPELINES = {
  'Verdantime III': {
    steps: [
      { tool: 'MongoDB', does: 'Read balance entries and accounts' },
      { tool: 'Spark', does: 'Find each account’s month-end balance, then total assets, debts and net worth' },
      { tool: 'S3', does: 'Save the result' },
      { tool: 'MongoDB', does: 'Load the new report and keep the last one as a backup' },
      { tool: 'React and MCP', does: 'Show it in the app, or ask Claude about it' },
    ],
    note: 'Each job run is logged, and tests check the net worth math. The MCP server is read-only unless saving is turned on, and each person signs in to reach only their own data.',
  },
  'AppsByMatthew IV': {
    steps: [
      { tool: 'OpenAI', does: 'Decide what to look up: search what’s written, or count and filter projects' },
      { tool: 'pgvector', does: 'Search Postgres by meaning and by keyword, then merge the results' },
      { tool: 'OpenAI', does: 'Re-rank the matches and answer from the best ones' },
      { tool: 'Postgres', does: 'Log timing, token counts and matched projects in a star schema' },
      { tool: 'Spark', does: 'Summarize a day of chats, then send it to S3, Postgres and Slack' },
    ],
    note: 'When a project changes, a database trigger queues it and a background job updates the search index. Running the report again for the same day replaces that day’s numbers in Postgres, so nothing is counted twice.',
  },
  'LevelUpMyResume I': {
    steps: [
      { tool: 'S3', does: 'Upload a PDF of your work' },
      { tool: 'Gemini', does: 'Read it and pull out the strongest points' },
      { tool: 'MongoDB', does: 'Save the points as structured data' },
      { tool: 'React', does: 'Search them and mark favorites' },
    ],
  },
};
