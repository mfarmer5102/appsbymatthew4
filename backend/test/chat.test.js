// The chat's lookup loop, with the database and OpenAI replaced, so nothing is written.
import {afterEach, beforeEach, mock, test} from 'node:test';
import assert from 'node:assert/strict';

process.env.SUPABASE_DB_URL ??= 'postgres://unused@127.0.0.1:1/unused';
process.env.OPENAI_API_KEY ??= 'unused';

const {db} = await import('../src/configuration/database.js');
const {openai_config} = await import('../src/configuration/openai.js');
const {do_send_message} = await import('../src/data/chat.js');

const usage = {input: 100, output: 10};
const says = (text) => ({output: [{type: 'message'}], text, model: 'test', usage});
const calls = (...tools) => ({
    output: tools.map(([name, args], i) => ({
        type: 'function_call', call_id: `call_${i}`, name, arguments: JSON.stringify(args),
    })),
    text: '', model: 'test', usage,
});

const PASSAGES = [1, 2, 3, 4].map((application_key) => ({
    application_key, title: `Project ${application_key}`, passage_text: `About ${application_key}`, score: 0.5,
}));

let logged;
let history;

beforeEach(() => {
    logged = [];
    history = [];
    mock.method(console, 'error', () => {});
    mock.method(db, 'query', async (sql) => ({rows: /fact_chat_message/.test(sql) ? [...history].reverse() : PASSAGES}));
    mock.method(db, 'transaction', async (run) => run({
        query: async (sql, params) => {
            logged.push({sql, params});
            return {rows: [{turn_ordinal: 1, message_ordinal: 1, chat_message_key: 9}]};
        },
    }));
    mock.method(openai_config, 'embed', async (texts) => texts.map(() => [0]));
    mock.method(openai_config, 'rerank', async () => ({best: [2, 0], usage: {input: 50, output: 5}}));
});
afterEach(() => mock.restoreAll());

// The script's last step repeats, for tests of a model that never stops.
const script = (...steps) => mock.method(openai_config, 'respond', async () =>
    (steps.length > 1 ? steps.shift() : steps[0]));

const ask = (message, session_id = 'session_a') => do_send_message({body: {message, session_id}});

test('looks things up, answers, and cites only the projects it names', async () => {
    const respond = script(calls(['search_passages', {query: 'x'}]), says('It is **Project 3**.'));
    const reply = await ask('What is it?');

    assert.deepEqual(reply.sources, [
        {title: 'Project 3', link: 'https://www.appsbymatthew.com/applications/3', score: 0.5},
    ]);

    const {input} = respond.mock.calls[1].arguments[0];
    assert.equal(input.at(-2).type, 'function_call');
    assert.equal(input.at(-1).call_id, 'call_0');
    // Best first, as re-ranked, and without what the re-ranker left out.
    assert.deepEqual(JSON.parse(input.at(-1).output).passages.map((passage) => passage.project), ['Project 3', 'Project 1']);

    // Every model call counts toward the logged tokens: two steps and the re-ranking.
    const assistant = logged.find(({sql}) => /'assistant'/.test(sql)).params;
    assert.ok(assistant.includes(250) && assistant.includes(25));
    assert.match(assistant.at(-1), /"name":"search_passages".*"results":2/);
});

test('work history reaches the model as jobs and education, and cites no project', async () => {
    db.query.mock.mockImplementation(async (sql) => ({rows: /dim_career_entry/.test(sql) ? [
        {entry_type: 'job', organization: 'Acme', title: 'Engineer', details: 'Built it.', started: 'May 2020', ended: 'present'},
        {entry_type: 'education', organization: 'A College', title: 'A degree', details: null, started: '2011', ended: '2014'},
    ] : []}));
    const respond = script(calls(['get_work_history', {}]), says('He works at Acme.'));
    const reply = await ask('Where does he work?');

    const {jobs, education} = JSON.parse(respond.mock.calls[1].arguments[0].input.at(-1).output);
    assert.deepEqual(jobs, [{organization: 'Acme', title: 'Engineer', details: 'Built it.', started: 'May 2020', ended: 'present'}]);
    assert.equal(education[0].organization, 'A College');
    assert.deepEqual(reply.sources, []);
});

test('a failed re-ranking falls back to the fused order', async () => {
    openai_config.rerank.mock.mockImplementation(async () => { throw new Error('slow'); });
    const respond = script(calls(['search_passages', {query: 'x'}]), says('Done.'));
    await ask('What is it?');
    const {passages} = JSON.parse(respond.mock.calls[1].arguments[0].input.at(-1).output);
    assert.equal(passages[0].project, 'Project 1');
});

test('earlier turns come before the new question', async () => {
    history = [{role: 'user', content: 'First?'}, {role: 'assistant', content: 'Yes.'}];
    const respond = script(says('Again, yes.'));
    await ask('And now?');
    assert.deepEqual(respond.mock.calls[0].arguments[0].input, [...history, {role: 'user', content: 'And now?'}]);
});

test('a malformed session id is replaced', async () => {
    script(says('Hi.'));
    for (const bad of [{a: 1}, 'x'.repeat(200), "a' OR 1=1"]) {
        assert.match((await ask('Hello', bad)).session_id, /^session_[0-9a-f-]{36}$/);
    }
    assert.equal((await ask('Hello', 'session_ok')).session_id, 'session_ok');
});

test('a model that keeps looking things up is made to answer', async () => {
    const respond = mock.method(openai_config, 'respond', async ({allow_tools}) =>
        (allow_tools ? calls(['search_passages', {query: 'x'}]) : says('Enough.')));
    assert.equal((await ask('Loop')).message, 'Enough.');
    assert.equal(respond.mock.callCount(), 4);
});

test('a failed lookup is reported to the model, not to the visitor', async () => {
    const respond = script(calls(['no_such_tool', {}]), says('I could not check.'));
    const reply = await ask('What?');
    assert.equal(reply.error, undefined);
    assert.match(respond.mock.calls[1].arguments[0].input.at(-1).output, /failed/);
});

test('a failed or empty answer is an apology, and is logged as an error', async () => {
    script(says('  '));
    const reply = await ask('What?');
    assert.equal(reply.error, true);
    assert.deepEqual(reply.sources, []);
    assert.ok(logged.find(({sql}) => /'assistant'/.test(sql)).params.includes(true));
});
