/**
 * Asks a running chat API the questions in questions.js and checks the answers.
 *
 *   npm run eval -- https://www.appsbymatthew.com/api [output.json] [case-id ...]
 *
 * It asks at most 10 questions a minute, the API's limit, so a full run takes a few
 * minutes. Turns are logged under session ids that start with "eval-": leave those out of
 * chat reports, and use them to look up tokens and timings in fact_chat_message.
 */
import {writeFileSync} from 'node:fs';
import {setTimeout as sleep} from 'node:timers/promises';

import {CASES} from './questions.js';
import {mentions_title} from '../src/_library/functions/mentions.js';

const [base = 'http://localhost:2021/api', output, ...only] = process.argv.slice(2);
const MS_BETWEEN_QUESTIONS = 6200;
const run_id = `eval-${new Date().toISOString().slice(0, 19)}`;

function find_problems(answer, {projects = [], absent = [], matches = [], avoids = []}) {
    return [
        ...projects.filter((title) => !mentions_title(answer, title)).map((title) => `missing ${title}`),
        ...absent.filter((title) => mentions_title(answer, title)).map((title) => `should not name ${title}`),
        ...matches.filter((pattern) => !pattern.test(answer)).map((pattern) => `no match for ${pattern}`),
        ...avoids.filter((pattern) => pattern.test(answer)).map((pattern) => `should not match ${pattern}`),
    ];
}

let next_question_at = 0;

async function ask(message, session_id) {
    await sleep(Math.max(0, next_question_at - Date.now()));
    const started_at = Date.now();
    next_question_at = started_at + MS_BETWEEN_QUESTIONS;
    const response = await fetch(`${base}/chat`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({message, session_id}),
    });
    const body = await response.json();
    if (!response.ok || body.error) throw new Error(`HTTP ${response.status}: ${body.message ?? body}`);
    return {...body, latency_ms: Date.now() - started_at};
}

const results = [];
for (const test_case of CASES.filter(({id}) => only.length === 0 || only.includes(id))) {
    const session_id = `${run_id}-${test_case.id}`;
    const turns = [];
    let problems;
    try {
        for (const message of test_case.ask) turns.push(await ask(message, session_id));
        problems = find_problems(turns.at(-1).message, test_case);
    } catch (error) {
        problems = [error.message];
    }
    results.push({
        id: test_case.id, kind: test_case.kind, passed: problems.length === 0, problems, session_id,
        turns: turns.map(({message, sources, latency_ms}, i) => ({
            question: test_case.ask[i], answer: message, sources: sources.map(({title}) => title), latency_ms,
        })),
    });
    console.log(`${problems.length ? 'FAIL' : 'pass'}  ${test_case.id}${problems.length ? `: ${problems.join('; ')}` : ''}`);
}

for (const kind of new Set(results.map((result) => result.kind))) {
    const of_kind = results.filter((result) => result.kind === kind);
    console.log(`${kind}: ${of_kind.filter((result) => result.passed).length}/${of_kind.length}`);
}
const latencies = results.flatMap(({turns}) => turns.map((turn) => turn.latency_ms)).sort((a, b) => a - b);
console.log(`total: ${results.filter((result) => result.passed).length}/${results.length}, ` +
    `median answer ${Math.round(latencies[Math.floor(latencies.length / 2)] ?? 0)} ms (sessions ${run_id}-*)`);
if (output) writeFileSync(output, `${JSON.stringify(results, null, 2)}\n`);
