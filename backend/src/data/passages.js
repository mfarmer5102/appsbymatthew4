import {db, SCHEMA, EMBEDDING_MODEL_VERSION} from '../configuration/database.js';
import {openai_config} from '../configuration/openai.js';

// How many each search contributes, how many go to the re-ranker, how many the model reads.
const PER_SEARCH = 40;
const CANDIDATES = 20;
const RESULTS = 6;
const RESULTS_WHEN_NONE_RANKED = 3;

/**
 * Hybrid search. Vectors find passages that mean the same thing; full-text search finds
 * exact names and terms that vectors blur. Reciprocal rank fusion merges the two lists by
 * position, because their scores are not comparable.
 *
 * Each search is its own LIMITed subquery so that it can use its index. Every word is
 * optional in the text search, since a question rarely shares all its words with a passage.
 */
const HYBRID_SEARCH = `
    WITH text_query AS (
        SELECT replace(plainto_tsquery('english', $2)::text, ' & ', ' | ')::tsquery AS terms
    ),
    by_meaning AS (
        SELECT passage_key, embedding <=> $1::vector AS distance
        FROM ${SCHEMA}.dim_application_passage
        WHERE model_version = $3
        ORDER BY embedding <=> $1::vector
        LIMIT ${PER_SEARCH}
    ),
    by_words AS (
        SELECT p.passage_key, ts_rank_cd(p.search_text, t.terms) AS text_rank
        FROM ${SCHEMA}.dim_application_passage p, text_query t
        WHERE p.search_text @@ t.terms
          AND p.model_version = $3
        ORDER BY text_rank DESC
        LIMIT ${PER_SEARCH}
    ),
    fused AS (
        SELECT passage_key, SUM(1.0 / (60 + position)) AS fused_score
        FROM (
            SELECT passage_key, row_number() OVER (ORDER BY distance) AS position FROM by_meaning
            UNION ALL
            SELECT passage_key, row_number() OVER (ORDER BY text_rank DESC) FROM by_words
        ) AS ranked
        GROUP BY passage_key
    )
    SELECT p.application_key, a.title, p.passage_text,
           1 - (p.embedding <=> $1::vector) AS score
    FROM fused f
    JOIN ${SCHEMA}.dim_application_passage p ON p.passage_key = f.passage_key
    JOIN ${SCHEMA}.dim_application a ON a.application_key = p.application_key
    WHERE a.deleted_at IS NULL
    ORDER BY f.fused_score DESC, p.passage_key
    LIMIT ${CANDIDATES}
`;

async function rerank(query, candidates) {
    if (candidates.length <= RESULTS_WHEN_NONE_RANKED) return {passages: candidates, usage: null};
    try {
        const {best, usage} = await openai_config.rerank(query, candidates.map((row) => row.passage_text));
        const passages = best.length > 0
            ? best.slice(0, RESULTS).map((i) => candidates[i])
            : candidates.slice(0, RESULTS_WHEN_NONE_RANKED);
        return {passages, usage};
    } catch (error) {
        // The fused order is a good answer already.
        console.error('Re-ranking failed; using the fused order:', error.message);
        return {passages: candidates.slice(0, RESULTS), usage: null};
    }
}

/**
 * Find the passages that best answer a query.
 *
 * @returns {Promise<{passages: Array, usage: object|null, embedding_ms: number, search_ms: number}>}
 */
export async function search_passages(query) {
    const started_at = Date.now();
    const [embedding] = await openai_config.embed([query]);
    const embedded_at = Date.now();

    const {rows} = await db.query(HYBRID_SEARCH, [JSON.stringify(embedding), query, EMBEDDING_MODEL_VERSION]);
    const searched_at = Date.now();

    return {
        ...await rerank(query, rows),
        embedding_ms: embedded_at - started_at,
        search_ms: searched_at - embedded_at,
    };
}
