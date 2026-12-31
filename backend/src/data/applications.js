import {db, SCHEMA} from '../configuration/database.js';
import {
    parse_optional_text,
    parse_optional_bool,
    parse_optional_int,
    parse_pagination,
    build_pagination,
} from '../_library/functions/query_params.js';

// bridge_application_repository is keyed on (application_key, repository_url) with no
// ordinal column, so the source array's order is not recoverable. Sorting by URL at
// least makes "the first repository" stable across requests.
export const APPLICATION_COLUMNS = `
    a.application_key,
    a.title,
    a.description,
    a.publish_date,
    a.support_status_key,
    ss.support_status,
    a.image_filename,
    a.deployed_url,
    a.is_featured,
    a.created_at,
    a.updated_at,
    COALESCE(sk.skill_keys, ARRAY[]::int[]) AS skill_keys,
    COALESCE(sk.skills, ARRAY[]::text[]) AS skills,
    COALESCE(rp.repository_urls, ARRAY[]::text[]) AS repository_urls
`;

export const APPLICATION_JOINS = `
    FROM ${SCHEMA}.dim_application a
    JOIN ${SCHEMA}.dim_support_status ss
        ON ss.support_status_key = a.support_status_key
    LEFT JOIN LATERAL (
        SELECT array_agg(s.skill_key ORDER BY s.skill) AS skill_keys,
               array_agg(s.skill     ORDER BY s.skill) AS skills
        FROM ${SCHEMA}.bridge_application_skill b
        JOIN ${SCHEMA}.dim_skill s ON s.skill_key = b.skill_key
        WHERE b.application_key = a.application_key
          AND s.deleted_at IS NULL
    ) sk ON TRUE
    LEFT JOIN LATERAL (
        SELECT array_agg(r.repository_url ORDER BY r.repository_url) AS repository_urls
        FROM ${SCHEMA}.bridge_application_repository r
        WHERE r.application_key = a.application_key
    ) rp ON TRUE
`;

// Bound with a fixed placeholder count so the identical clause can drive both the page
// query and the count query. An absent filter arrives as null and drops out. $1 is an
// exact title match; $4 is a case-insensitive substring of the title or description.
const APPLICATION_FILTERS = `
    WHERE a.deleted_at IS NULL
      AND ($1::text    IS NULL OR a.title = $1)
      AND ($2::boolean IS NULL OR a.is_featured = $2)
      AND ($3::int     IS NULL OR a.support_status_key = $3)
      AND ($4::text    IS NULL
           OR a.title ILIKE '%' || $4 || '%'
           OR a.description ILIKE '%' || $4 || '%')
`;

export const do_get_many = async ({query = {}} = {}) => {
    const title = parse_optional_text(query.title);
    const is_featured = parse_optional_bool(query.featured);
    const support_status_key = parse_optional_int(query.support_status_key);
    const search = parse_optional_text(query.search);
    const {limit, offset} = parse_pagination(
        query.limit,
        query.offset,
    );

    const filter_params = [title, is_featured, support_status_key, search];

    const {rows} = await db.query(
        `
        SELECT ${APPLICATION_COLUMNS}
        ${APPLICATION_JOINS}
        ${APPLICATION_FILTERS}
        ORDER BY a.publish_date DESC, a.application_key DESC
        LIMIT $5 OFFSET $6
        `,
        [...filter_params, limit, offset],
    );

    // Counted separately rather than with COUNT(*) OVER(), which would report 0 for an
    // offset past the end of the result set and break hasMore.
    const {rows: count_rows} = await db.query(
        `SELECT COUNT(*) AS total FROM ${SCHEMA}.dim_application a ${APPLICATION_FILTERS}`,
        filter_params,
    );

    return {
        data: rows,
        pagination: build_pagination(count_rows[0].total, limit, offset, rows.length),
    };
};
