import {db, SCHEMA} from '../configuration/database.js';

/**
 * Matthew's jobs and education, newest first. All of it at once: it is short, and a question
 * about a career usually needs the whole of it.
 */
export async function list_career() {
    const {rows} = await db.query(
        `
        SELECT entry_type, organization, title, details,
               to_char(start_date, period.format) AS started,
               COALESCE(to_char(end_date, period.format), 'present') AS ended
        FROM ${SCHEMA}.dim_career_entry
        CROSS JOIN LATERAL (
            SELECT CASE entry_type WHEN 'education' THEN 'YYYY' ELSE 'FMMonth YYYY' END AS format
        ) AS period
        WHERE deleted_at IS NULL
        ORDER BY end_date DESC NULLS FIRST, start_date DESC NULLS FIRST, career_entry_key
        `,
    );
    return rows;
}
