import {db, SCHEMA, EMBEDDING_MODEL_VERSION} from '../configuration/database.js';
import {openai_config} from '../configuration/openai.js';

/**
 * The chat's search index: one embedding per application, stored with the exact text it
 * was made from. Projects are edited directly in the database, where nothing tells this
 * code about a change, so each chat turn compares that text with the current one and
 * re-embeds whatever differs.
 */

// A visitor is waiting, so a slow refresh is abandoned and the next turn tries again.
const REFRESH_REQUEST_OPTIONS = {timeout: 5000, maxRetries: 0};

/**
 * Build the text an application is embedded from. Skill names and the support status
 * label are resolved from their keys first, so the vector reflects readable terms
 * ("React", "Active") rather than surrogate integers a user would never type.
 */
export function format_for_vectorization({title, description, skills, support_status}) {
    const parts = [];

    if (title) parts.push(`Title: ${title}`);
    if (description) parts.push(`Description: ${description}`);
    if (skills && skills.length > 0) parts.push(`Technologies/Skills: ${skills.join(', ')}`);
    if (support_status) parts.push(`Support Status: ${support_status}`);

    return parts.join('\n');
}

/**
 * Store embeddings with the text each was made from. One statement in key order, so two
 * chat turns refreshing the same applications cannot deadlock.
 *
 * @param {{query: Function}} client - The pool, or a transaction's client
 * @param {Array<{application_key: number, text: string, embedding: number[]}>} entries
 */
export async function upsert_embeddings(client, entries) {
    if (entries.length === 0) return;

    await client.query(
        `
        INSERT INTO ${SCHEMA}.dim_application_embedding
            (application_key, model_version, embedding, embedded_text)
        SELECT u.application_key, $1, u.embedding::vector, u.embedded_text
        FROM UNNEST($2::int[], $3::text[], $4::text[])
            AS u(application_key, embedding, embedded_text)
        ORDER BY u.application_key
        ON CONFLICT (application_key, model_version)
        DO UPDATE SET embedding = EXCLUDED.embedding,
                      embedded_text = EXCLUDED.embedded_text,
                      created_at = now()
        `,
        [
            EMBEDDING_MODEL_VERSION,
            entries.map((entry) => entry.application_key),
            // pgvector's text input format is a bracketed list, which is exactly JSON's.
            entries.map((entry) => JSON.stringify(entry.embedding)),
            entries.map((entry) => entry.text),
        ],
    );
}

async function select_outdated() {
    const {rows} = await db.query(
        `
        SELECT a.application_key, a.title, a.description, ss.support_status,
               e.embedded_text,
               ARRAY(
                   SELECT s.skill
                   FROM ${SCHEMA}.bridge_application_skill b
                   JOIN ${SCHEMA}.dim_skill s ON s.skill_key = b.skill_key
                   WHERE b.application_key = a.application_key
                     AND s.deleted_at IS NULL
                   ORDER BY s.skill
               ) AS skills
        FROM ${SCHEMA}.dim_application a
        JOIN ${SCHEMA}.dim_support_status ss
            ON ss.support_status_key = a.support_status_key
        LEFT JOIN ${SCHEMA}.dim_application_embedding e
            ON e.application_key = a.application_key AND e.model_version = $1
        WHERE a.deleted_at IS NULL
        `,
        [EMBEDDING_MODEL_VERSION],
    );

    return rows
        .map((row) => ({
            application_key: row.application_key,
            text: format_for_vectorization(row),
            embedded_text: row.embedded_text,
        }))
        .filter((row) => row.text !== row.embedded_text);
}

/**
 * Embed every live application that is missing from the index or has changed since it
 * was embedded. Usually that is none, and the cost is one small query.
 *
 * Never throws: an out-of-date index still answers most questions, so a failure here
 * must not cost the visitor their answer. Callers await it, because Lambda freezes once
 * the response is returned.
 */
export async function refresh_outdated_embeddings() {
    try {
        const outdated = await select_outdated();
        if (outdated.length === 0) return;

        const embeddings = await openai_config.batchGenerateEmbeddings(
            outdated.map((row) => row.text),
            REFRESH_REQUEST_OPTIONS,
        );
        await upsert_embeddings(db, outdated.map((row, i) => ({...row, embedding: embeddings[i]})));

        console.log(`Refreshed ${outdated.length} application embedding(s).`);
    } catch (error) {
        console.error('Refreshing application embeddings failed:', error.message);
    }
}
