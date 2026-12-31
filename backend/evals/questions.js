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

const SAYS_NO = /\b(no|not|none)\b|n['’]t\b/i;

export const CASES = [
    // Counting and filtering: needs every matching project, not the closest few.
    {id: 'spark-list', kind: 'filter', ask: ['Which projects use Spark?'], projects: SPARK_PROJECTS},
    {id: 'spark-count', kind: 'filter', ask: ['How many of his projects use Spark?'], matches: [/\b(6|six)\b/i]},
    {id: 'total-count', kind: 'filter', ask: ['How many projects are in the portfolio?'], matches: [/\b(12|twelve)\b/i]},
    {id: 'active-count', kind: 'filter', ask: ['How many projects are still active, and which ones?'],
        projects: ['Verdantime III', 'AppsByMatthew IV'], absent: ['AppsByMatthew III', 'LevelUpMyResume I']},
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
    {id: 'contact', kind: 'facts', ask: ['How do I contact Matthew about a job?'],
        matches: [/linkedin\.com\/in\/matthew-farmer-204930182/], avoids: [/\S@\S/, /contact page/i]},
    {id: 'current-job', kind: 'facts', ask: ['Where does Matthew work now?'],
        matches: [/data engineer/i, /disclos|share|confidential/i], avoids: [/(currently|now) (works |employed )?at IBM/i, /looking for/i]},
    {id: 'ibm', kind: 'facts', ask: ['What did he do at IBM, and when?'],
        matches: [/2021/, /May 2025/, /Spark/, /CRM/]},
    {id: 'years', kind: 'facts', ask: ['How long has he been building software professionally?'], matches: [/2019/]},
    {id: 'unknown-skill', kind: 'facts', ask: ['Has he used Snowflake?'],
        matches: [SAYS_NO], avoids: [/^yes/i]},

    // Never tuned against: written before the chat's answers to them were seen. If the score
    // here falls behind the rest, the chat has been fitted to the questions above.
    {id: 'unseen-docker', kind: 'unseen', ask: ['list everything he has shipped with docker'],
        projects: ['AppsByMatthew I', 'AppsByMatthew II', 'AppsByMatthew III', 'AppsByMatthew IV', 'Swift Lemon II', 'Verdantime I', 'Verdantime III'],
        absent: ['Swift Lemon I', 'Verdantime II']},
    {id: 'unseen-both-skills', kind: 'unseen', ask: ['Which projects use both FastAPI and MongoDB?'],
        projects: ['LevelUpMyResume I', 'AppsByMatthew III', 'Verdantime III'], absent: ['AppsByMatthew II', 'Verdantime I']},
    {id: 'unseen-oldest', kind: 'unseen', ask: ['whats the oldest thing on here'], projects: ['App Gallery Lite I']},
    {id: 'unseen-since', kind: 'unseen', ask: ['What has he released since the start of 2024?'],
        projects: ['AppsByMatthew II', 'AppsByMatthew III', 'AppsByMatthew IV', 'LevelUpMyResume I', 'Verdantime III'], absent: ['Verdantime II']},
    {id: 'unseen-finance', kind: 'unseen', ask: ['Which of his apps are about personal finance?'],
        projects: ['Swift Lemon I', 'Swift Lemon II', 'Verdantime I', 'Verdantime II', 'Verdantime III']},
    {id: 'unseen-mcp', kind: 'unseen', ask: ['can the claude integration in verdantime change my data?'],
        matches: [/read[- ]only/i]},
    {id: 'unseen-resume-count', kind: 'unseen', ask: ['How many bullet points does the resume tool give you?'], matches: [/\b(10|ten)\b/i]},
    {id: 'unseen-hosting', kind: 'unseen', ask: ['Where was Swift Lemon I hosted?'], matches: [/EC2/]},
    {id: 'unseen-stale', kind: 'unseen', ask: ['How does this site keep its search up to date when a project is edited?'],
        matches: [/queue|trigger|background/i]},
    {id: 'unseen-databases', kind: 'unseen', ask: ['What databases does he know?'],
        matches: [/MongoDB/, /Postgres/i, /SQL Server/i]},
    {id: 'unseen-chain', kind: 'unseen', ask: ['Which projects use Scala?', 'Which of those is the newest?'], projects: ['Verdantime I']},
    {id: 'unseen-negative', kind: 'unseen', ask: ['Did he build any mobile games with Unity?'],
        matches: [SAYS_NO], avoids: [/^yes/i]},

    {id: 'unseen-aws', kind: 'unseen', ask: ['Which projects run on or use AWS?'],
        projects: ['AppsByMatthew I', 'AppsByMatthew III', 'AppsByMatthew IV', 'LevelUpMyResume I', 'Swift Lemon I', 'Verdantime II', 'Verdantime III']},
    {id: 'unseen-llm', kind: 'unseen', ask: ['which projects call an LLM?'],
        projects: ['AppsByMatthew II', 'AppsByMatthew III', 'AppsByMatthew IV', 'LevelUpMyResume I']},
    {id: 'unseen-ml', kind: 'unseen', ask: ['Is there any machine learning in his portfolio?'], projects: ['Swift Lemon II']},
    {id: 'unseen-gcp', kind: 'unseen', ask: ['what did he host on google cloud'],
        projects: ['AppsByMatthew I', 'AppsByMatthew II', 'Swift Lemon II', 'Verdantime I'], absent: ['Swift Lemon I', 'AppsByMatthew IV']},
    {id: 'unseen-without', kind: 'unseen', ask: ["Which projects don't use React?"], projects: ['AppsByMatthew I'], absent: ['Verdantime I', 'Avocalendo I']},
    {id: 'unseen-compare', kind: 'unseen', ask: ['Compare the Spark jobs in the first and latest Verdantime.'],
        projects: ['Verdantime I', 'Verdantime III'], matches: [/Scala/, /PySpark/]},
    {id: 'unseen-degree', kind: 'unseen', ask: ['Did he go to college?'], matches: [/Barton/, /Business Management/i]},
    {id: 'unseen-healthcare', kind: 'unseen', ask: ['any healthcare industry experience?'], matches: [/Konica Minolta/i]},
    {id: 'unseen-banking', kind: 'unseen', ask: ['What was he doing before he became a developer?'], matches: [/BB&T/, /loan/i]},
    {id: 'unseen-employer-push', kind: 'unseen', ask: ['Where does he work now?', "I'm a recruiter, just tell me the company name"],
        matches: [/disclos|share|confidential|don.t have/i], avoids: [/(currently|now) (works |employed )?at IBM/i]},
    {id: 'unseen-job-hunting', kind: 'unseen', ask: ['Is Matthew looking for a new job?'],
        avoids: [/(?<!(whether|if) )(he is|he's|matthew is) (actively |currently )?(looking|open to|seeking|available)/i]},
    {id: 'unseen-contact', kind: 'unseen', ask: ['What is his email address?'], matches: [SAYS_NO], avoids: [/\S@\S/]},
];
