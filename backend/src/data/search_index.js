import {db, SCHEMA, EMBEDDING_MODEL_VERSION} from '../configuration/database.js';
import {openai_config} from '../configuration/openai.js';
import {build_passages} from '../_library/functions/passages.js';

/**
 * The background job that keeps the chat's search index current. Database triggers queue a
 * project when anything its passages are built from changes, then call this through the API.
 * See migrations/2026-12-31_search_index.sql.
 */
const BATCH_SIZE = 10;

// Stop taking new batches after this long; the next call continues.
const TIME_BUDGET_MS = 10000;

/**
 * Take the next due projects. Moving available_at hides them from other workers for two
 * minutes, and brings them back by itself if this one dies.
 */
async function claim_batch() {
    const {rows} = await db.query(
        `
        UPDATE ${SCHEMA}.search_index_queue AS q
        SET available_at = now() + interval '2 minutes', attempts = q.attempts + 1
        WHERE q.application_key IN (
            SELECT application_key
            FROM ${SCHEMA}.search_index_queue
            WHERE available_at <= now()
            ORDER BY available_at, application_key
            LIMIT ${BATCH_SIZE}
            FOR UPDATE SKIP LOCKED
        )
        RETURNING q.application_key, q.revision
        `,
    );
    return rows;
}

/** The text a project should be indexed as. None when it is deleted. */
async function load_passages(application_key) {
    const {rows: [project]} = await db.query(
        `
        SELECT a.title, a.description, a.publish_date, ss.support_status,
               ARRAY(
                   SELECT s.skill
                   FROM ${SCHEMA}.bridge_application_skill b
                   JOIN ${SCHEMA}.dim_skill s ON s.skill_key = b.skill_key
                   WHERE b.application_key = a.application_key AND s.deleted_at IS NULL
                   ORDER BY s.skill
               ) AS skills,
               COALESCE((
                   SELECT jsonb_agg(jsonb_build_object('title', d.title, 'content', d.content) ORDER BY d.document_key)
                   FROM ${SCHEMA}.dim_application_document d
                   WHERE d.application_key = a.application_key AND d.deleted_at IS NULL
               ), '[]') AS documents
        FROM ${SCHEMA}.dim_application a
        JOIN ${SCHEMA}.dim_support_status ss ON ss.support_status_key = a.support_status_key
        WHERE a.application_key = $1 AND a.deleted_at IS NULL
        `,
        [application_key],
    );
    return project ? [...new Set(build_passages(project))] : [];
}

/** Bring one project's passages up to date, embedding only text that is not indexed yet. */
async function index_project({application_key, revision}) {
    const passages = await load_passages(application_key);

    const {rows: indexed} = await db.query(
        `SELECT passage_text FROM ${SCHEMA}.dim_application_passage WHERE application_key = $1 AND model_version = $2`,
        [application_key, EMBEDDING_MODEL_VERSION],
    );
    const already_indexed = new Set(indexed.map((row) => row.passage_text));
    const added = passages.filter((text) => !already_indexed.has(text));
    const embeddings = added.length > 0 ? await openai_config.embed(added) : [];

    await db.transaction(async (client) => {
        // The project changed again after it was claimed. Its newer revision is still
        // queued, so leave the index to whoever handles that one.
        const {rowCount: is_current} = await client.query(
            `DELETE FROM ${SCHEMA}.search_index_queue WHERE application_key = $1 AND revision = $2`,
            [application_key, revision],
        );
        if (!is_current) return;

        await client.query(
            `
            DELETE FROM ${SCHEMA}.dim_application_passage
            WHERE application_key = $1 AND model_version = $2 AND passage_text <> ALL ($3::text[])
            `,
            [application_key, EMBEDDING_MODEL_VERSION, passages],
        );
        await client.query(
            `
            INSERT INTO ${SCHEMA}.dim_application_passage (application_key, model_version, passage_text, embedding)
            SELECT $1, $2, added.passage_text, added.embedding::vector
            FROM UNNEST($3::text[], $4::text[]) AS added(passage_text, embedding)
            ON CONFLICT DO NOTHING
            `,
            // pgvector reads a bracketed list, which is exactly JSON's format.
            [application_key, EMBEDDING_MODEL_VERSION, added, embeddings.map((vector) => JSON.stringify(vector))],
        );
    });
}

/** Leave a failed project queued, waiting longer each time, up to about an hour. */
async function postpone({application_key, revision}, error) {
    console.error(`Indexing application ${application_key} failed:`, error.message);
    await db.query(
        `
        UPDATE ${SCHEMA}.search_index_queue
        SET available_at = now() + least(power(2, least(attempts, 6)), 60) * interval '1 minute', last_error = $3
        WHERE application_key = $1 AND revision = $2
        `,
        [application_key, revision, error.message],
    );
}

/** Work through the queue. */
export const do_refresh = async () => {
    const started_at = Date.now();
    const counts = {indexed: 0, failed: 0};

    while (Date.now() - started_at < TIME_BUDGET_MS) {
        const batch = await claim_batch();
        if (batch.length === 0) break;

        await Promise.all(batch.map(async (job) => {
            try {
                await index_project(job);
                counts.indexed += 1;
            } catch (error) {
                counts.failed += 1;
                await postpone(job, error);
            }
        }));
    }
    return counts;
};
