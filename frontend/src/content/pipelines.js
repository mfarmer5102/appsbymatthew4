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
      { tool: 'OpenAI', does: 'Turn your question into an embedding' },
      { tool: 'pgvector', does: 'Find the closest projects in Postgres' },
      { tool: 'OpenAI', does: 'Answer using those projects' },
      { tool: 'Postgres', does: 'Log timing, token counts and matched projects in a star schema' },
      { tool: 'Spark', does: 'Summarize a day of chats, then send it to S3, Postgres and Slack' },
    ],
    note: 'Running the report again for the same day replaces that day’s numbers in Postgres, so nothing is counted twice.',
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
