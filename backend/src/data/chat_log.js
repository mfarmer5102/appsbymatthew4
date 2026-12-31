import {db, SCHEMA} from '../configuration/database.js';

/**
 * The conversation log for /api/chat, which is also the chat's memory. Nothing here may
 * cost the visitor their answer, so every failure is contained rather than propagated.
 */

const HISTORY_MESSAGES = 10;
const HISTORY_MESSAGE_LENGTH = 1500;

/**
 * The last few turns of a session, oldest first, as model input. Failed turns are left out:
 * the visitor saw an apology and will ask again.
 *
 * @returns {Promise<Array<{role: string, content: string}>>}
 */
export async function load_history(session_id) {
    try {
        const {rows} = await db.query(
            `
            SELECT m.role, left(m.content, ${HISTORY_MESSAGE_LENGTH}) AS content
            FROM ${SCHEMA}.fact_chat_message m
            WHERE m.session_id = $1
              AND m.created_at > now() - interval '1 day'
              AND NOT EXISTS (
                  SELECT 1 FROM ${SCHEMA}.fact_chat_message failed
                  WHERE failed.session_id = m.session_id
                    AND failed.turn_ordinal = m.turn_ordinal
                    AND failed.is_error
              )
            ORDER BY m.message_ordinal DESC
            LIMIT ${HISTORY_MESSAGES}
            `,
            [session_id],
        );
        return rows.reverse();
    } catch (error) {
        console.error('Loading chat history failed; answering without it:', error.message);
        return [];
    }
}

/**
 * The applications looked up for an answer, attached to the assistant row.
 *
 * This is everything the model was shown, which is a superset of the `sources` the API
 * returns: those are only the projects the answer names.
 */
async function insert_sources(client, chat_message_key, search_results) {
    if (!Array.isArray(search_results) || search_results.length === 0) return;

    // De-duplicated because the bridge's composite primary key would reject repeats.
    const seen = new Map();
    for (const result of search_results) {
        const application_key = Number(result?.application_key);
        const score = Number(result?.score);
        if (!Number.isInteger(application_key) || !Number.isFinite(score)) continue;
        if (!seen.has(application_key)) seen.set(application_key, score);
    }

    if (seen.size === 0) return;

    await client.query(
        `
        INSERT INTO ${SCHEMA}.bridge_chat_message_application (
            chat_message_key, application_key, similarity_score
        )
        SELECT $1, * FROM UNNEST($2::int[], $3::float4[])
        ON CONFLICT DO NOTHING
        `,
        [chat_message_key, [...seen.keys()], [...seen.values()]],
    );
}

/**
 * Persist one chat turn: the user's message, the assistant's reply, and the context
 * that produced it.
 *
 * Never throws. /api/chat is public and user-facing, and a logging failure must not
 * turn a good answer into the handler's canned apology, so errors are written to the
 * console and swallowed. The trade-off is that a broken log is silent in the response —
 * console output is the only signal.
 *
 * @param {object} turn
 */
export const log_chat_turn = async (turn) => {
    try {
        await db.transaction(async (client) => {
            // The ordinals come from what is already stored. Reading them inside
            // the transaction, plus UNIQUE (session_id, message_ordinal), is what makes
            // that safe if two turns of one session ever overlap — the loser rolls back
            // and its failure is contained by the catch below.
            const {rows: [position]} = await client.query(
                `
                SELECT COALESCE(MAX(turn_ordinal), 0) + 1 AS turn_ordinal,
                       COALESCE(MAX(message_ordinal), 0) + 1 AS message_ordinal
                FROM ${SCHEMA}.fact_chat_message
                WHERE session_id = $1
                `,
                [turn.session_id],
            );

            const turn_ordinal = Number(position.turn_ordinal);
            const message_ordinal = Number(position.message_ordinal);

            // The request side. `content` is the sanitized message, i.e. exactly what
            // the model was shown.
            await client.query(
                `
                INSERT INTO ${SCHEMA}.fact_chat_message (
                    session_id, turn_ordinal, message_ordinal, role, content,
                    ip_address, user_agent, embedding_model, embedding_ms, search_ms
                )
                VALUES ($1, $2, $3, 'user', $4, $5::inet, $6, $7, $8, $9)
                `,
                [
                    turn.session_id,
                    turn_ordinal,
                    message_ordinal,
                    turn.user_message,
                    turn.client?.ip_address ?? null,
                    turn.client?.user_agent ?? null,
                    turn.embedding_model ?? null,
                    turn.embedding_ms ?? null,
                    turn.search_ms ?? null,
                ],
            );

            // The response side, one ordinal later and sharing the turn.
            const {rows: [assistant]} = await client.query(
                `
                INSERT INTO ${SCHEMA}.fact_chat_message (
                    session_id, turn_ordinal, message_ordinal, role, content,
                    chat_model, prompt_tokens, completion_tokens, completion_ms,
                    latency_ms, is_error, error_detail, tool_calls
                )
                VALUES ($1, $2, $3, 'assistant', $4, $5, $6, $7, $8, $9, $10, $11, $12)
                RETURNING chat_message_key
                `,
                [
                    turn.session_id,
                    turn_ordinal,
                    message_ordinal + 1,
                    turn.assistant_message,
                    turn.chat_model ?? null,
                    turn.prompt_tokens ?? null,
                    turn.completion_tokens ?? null,
                    turn.completion_ms ?? null,
                    turn.latency_ms ?? null,
                    turn.is_error === true,
                    turn.error_detail ?? null,
                    JSON.stringify(turn.tool_calls ?? []),
                ],
            );

            await insert_sources(client, assistant.chat_message_key, turn.sources);
        });
    } catch (error) {
        console.error('Chat logging failed; the chat response was still returned:', error.message);
    }
};
