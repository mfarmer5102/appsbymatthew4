/**
 * Questions with known answers, for `npm run eval`. Each case is a conversation, and the
 * checks apply to its last answer:
 *
 *   projects   titles the answer must name
 *   absent     titles it must not name
 *   matches    patterns it must match
 *   avoids     patterns it must not match
 *
 * The expected answers come from the portfolio's own data, so update them when it changes.
 */
const SPARK_PROJECTS = [
    'AppsByMatthew I', 'Swift Lemon II', 'Verdantime I', 'Verdantime II', 'Verdantime III', 'AppsByMatthew IV',
];

export const CASES = [
    // Counting and filtering: needs every matching project, not the closest few.
    {id: 'spark-list', kind: 'filter', ask: ['Which projects use Spark?'], projects: SPARK_PROJECTS},
    {id: 'spark-count', kind: 'filter', ask: ['How many of his projects use Spark?'], matches: [/\b(6|six)\b/i]},
    {id: 'total-count', kind: 'filter', ask: ['How many projects are in the portfolio?'], matches: [/\b(12|twelve)\b/i]},
    {id: 'active-count', kind: 'filter', ask: ['How many projects are still active, and which ones?'],
        projects: ['Verdantime III', 'AppsByMatthew IV', 'LevelUpMyResume I'], absent: ['AppsByMatthew III']},
    {id: 'year-2020', kind: 'filter', ask: ['Which projects did he publish in 2020?'],
        projects: ['App Gallery Lite I', 'Swift Lemon I', 'AppsByMatthew I', 'Avocalendo I'], absent: ['Swift Lemon II']},
    {id: 'postgres', kind: 'filter', ask: ['Which projects use Postgres?'], projects: ['Avocalendo I', 'AppsByMatthew IV']},
    {id: 'newest', kind: 'filter', ask: ['What is his newest project?'], projects: ['AppsByMatthew IV']},
    {id: 'vue', kind: 'filter', ask: ['Has he built anything with Vue?'], matches: [/AppsByMatthew I\b|portfolio/i], avoids: [/^no\b/i]},
    {id: 'ai-list', kind: 'filter', ask: ['Which of his projects have AI built in?'],
        projects: ['LevelUpMyResume I', 'AppsByMatthew II', 'AppsByMatthew III', 'AppsByMatthew IV']},

    // Meaning and detail: needs the right passage.
    {id: 'forecast', kind: 'search', ask: ['Did he ever build something that predicts where your finances are heading?'],
        projects: ['Swift Lemon II']},
    {id: 'java', kind: 'search', ask: ['Has he used Java or Spring Boot in a project?'], projects: ['Avocalendo I']},
    {id: 'redis', kind: 'search', ask: ['What did he use Redis for?'], projects: ['Swift Lemon I'], matches: [/cach/i]},
    {id: 'net-worth-steps', kind: 'search', ask: ['How does the Verdantime III pipeline work out net worth, step by step?'],
        projects: ['Verdantime III'], matches: [/month[- ]end/i, /S3/]},
    {id: 'rerun', kind: 'search', ask: ['In AppsByMatthew IV, what happens if the chat report runs twice for the same day?'],
        matches: [/replac|overwrit|twice/i], avoids: [/don.t have|not (specified|mentioned|available)/i]},

    // Follow-ups: needs the earlier turns.
    {id: 'follow-up-it', kind: 'memory', ask: ['Tell me about LevelUpMyResume.', 'What is it built with?'],
        matches: [/Gemini/, /FastAPI/]},
    {id: 'follow-up-previous', kind: 'memory', ask: ['What is Verdantime III?', 'And what did the version before that one change about its Spark jobs?'],
        projects: ['Verdantime II'], matches: [/PySpark/i]},
    {id: 'follow-up-recall', kind: 'memory', ask: ['Has he worked with Kubernetes?', 'Which technology did I just ask you about?'],
        matches: [/Kubernetes/i]},

    // Facts about Matthew, and knowing what it does not know.
    {id: 'career-scale', kind: 'facts', ask: ['How much data has Matthew worked with in his career?'],
        matches: [/hundreds of millions/i]},
    {id: 'writes-code', kind: 'facts', ask: ['Does Matthew write his own code or does AI do it?'],
        matches: [/workflow|efficien|faster|speed/i], avoids: [/AI writes his code|relies on AI to/i]},
    {id: 'unknown-skill', kind: 'facts', ask: ['Has he used Snowflake?'],
        matches: [/\b(no|not|n't|doesn.t|isn.t|don.t)\b/i], avoids: [/^yes/i]},
];
