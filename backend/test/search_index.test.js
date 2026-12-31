// The background indexing job, with the database and OpenAI replaced, so nothing is written.
import {afterEach, mock, test} from 'node:test';
import assert from 'node:assert/strict';

process.env.SUPABASE_DB_URL ??= 'postgres://unused@127.0.0.1:1/unused';
process.env.OPENAI_API_KEY ??= 'unused';

const {db} = await import('../src/configuration/database.js');
const {openai_config} = await import('../src/configuration/openai.js');
const {build_passages} = await import('../src/_library/functions/passages.js');
const {do_refresh} = await import('../src/data/search_index.js');

afterEach(() => mock.restoreAll());

const PROJECT = {
    title: 'Demo', description: 'A demo.', publish_date: '2026-01-02', support_status: 'Active',
    skills: ['Spark'], documents: [{title: 'How', content: 'One.\n\n## Two\nThree.'}],
};

function setup({project = PROJECT, indexed = [], is_current = true, embed} = {}) {
    let batches = 1;
    const writes = [];
    const statements = [];
    mock.method(console, 'error', () => {});
    mock.method(db, 'query', async (sql, params) => {
        statements.push({sql, params});
        if (/SKIP LOCKED/.test(sql)) return {rows: batches-- > 0 ? [{application_key: 1, revision: 4}] : []};
        if (/SELECT passage_text/.test(sql)) return {rows: indexed.map((passage_text) => ({passage_text}))};
        return {rows: project ? [project] : []};
    });
    mock.method(db, 'transaction', async (run) => run({
        query: async (sql, params) => {
            writes.push({sql, params});
            return {rowCount: is_current ? 1 : 0};
        },
    }));
    const embedding = mock.method(openai_config, 'embed', embed ?? (async (texts) => texts.map((text) => [text.length])));
    return {writes, statements, embedding};
}

test('embeds only passages that are not indexed yet', async () => {
    const passages = build_passages(PROJECT);
    assert.equal(passages.length, 3);

    const {writes, embedding} = setup({indexed: [passages[0], 'An old passage.']});
    assert.deepEqual(await do_refresh(), {indexed: 1, failed: 0});

    assert.deepEqual(embedding.mock.calls[0].arguments[0], passages.slice(1));
    const [dequeue, remove, insert] = writes;
    assert.deepEqual(dequeue.params, [1, 4]);
    assert.deepEqual(remove.params[2], passages);
    assert.deepEqual(insert.params[2], passages.slice(1));
    assert.deepEqual(insert.params[3], passages.slice(1).map((text) => `[${text.length}]`));
});

test('a deleted project loses its passages without calling OpenAI', async () => {
    const {writes, embedding} = setup({project: null, indexed: ['Old.']});
    await do_refresh();
    assert.equal(embedding.mock.callCount(), 0);
    assert.deepEqual(writes[1].params[2], []);
});

test('a project that changed again while being indexed is left to the newer revision', async () => {
    const {writes} = setup({is_current: false});
    await do_refresh();
    assert.equal(writes.length, 1);
});

test('a failure keeps the project queued, with the reason', async () => {
    const {writes, statements} = setup({embed: async () => { throw new Error('down'); }});
    assert.deepEqual(await do_refresh(), {indexed: 0, failed: 1});
    assert.equal(writes.length, 0);
    assert.deepEqual(statements.find(({sql}) => /last_error/.test(sql)).params, [1, 4, 'down']);
});
