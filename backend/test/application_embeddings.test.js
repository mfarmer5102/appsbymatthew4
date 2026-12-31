// The chat index refresh, with the database and OpenAI replaced, so nothing is written.
import {afterEach, mock, test} from 'node:test';
import assert from 'node:assert/strict';

process.env.SUPABASE_DB_URL ??= 'postgres://unused@127.0.0.1:1/unused';
process.env.OPENAI_API_KEY ??= 'unused';

const {db} = await import('../src/configuration/database.js');
const {openai_config} = await import('../src/configuration/openai.js');
const {format_for_vectorization, refresh_outdated_embeddings} =
    await import('../src/data/application_embeddings.js');

const project = (application_key, overrides = {}) => {
    const row = {
        application_key, title: `Project ${application_key}`, description: 'A project.',
        skills: ['React'], support_status: 'Active',
    };
    return {...row, embedded_text: format_for_vectorization(row), ...overrides};
};

const setup = (rows, embed = async (texts) => texts.map((text) => [text.length])) => {
    mock.method(console, 'log', () => {});
    mock.method(console, 'error', () => {});
    return {
        query: mock.method(db, 'query', async () => ({rows})),
        embed: mock.method(openai_config, 'batchGenerateEmbeddings', embed),
    };
};

afterEach(() => mock.restoreAll());

test('an up-to-date index calls OpenAI and writes nothing', async () => {
    const {query, embed} = setup([project(1), project(2)]);
    await refresh_outdated_embeddings();
    assert.equal(embed.mock.callCount(), 0);
    assert.equal(query.mock.callCount(), 1);
});

test('embeds only what is missing or changed, and stores the text used', async () => {
    const {query, embed} = setup([
        project(1),
        project(2, {embedded_text: null}),
        project(3, {description: 'Rewritten.'}),
        project(4, {skills: ['React', 'Spark']}),
        project(5, {support_status: 'Retired'}),
    ]);
    await refresh_outdated_embeddings();

    const [texts] = embed.mock.calls[0].arguments;
    assert.equal(texts.length, 4);
    assert.match(texts[1], /Rewritten\./);

    const [, [, keys, vectors, stored]] = query.mock.calls[1].arguments;
    assert.deepEqual(keys, [2, 3, 4, 5]);
    assert.deepEqual(stored, texts);
    assert.deepEqual(vectors, texts.map((text) => `[${text.length}]`));
});

test('a failure is contained, so chat still answers', async () => {
    const {query} = setup([project(1, {embedded_text: null})], async () => {
        throw new Error('down');
    });
    await refresh_outdated_embeddings();
    assert.equal(query.mock.callCount(), 1);
});
