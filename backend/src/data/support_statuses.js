import {db, SCHEMA} from '../configuration/database.js';
import {
    parse_optional_text,
    parse_pagination,
    build_pagination,
} from '../_library/functions/query_params.js';

const SUPPORT_STATUS_COLUMNS = `
    ss.support_status_key,
    ss.support_status,
    ss.created_at,
    ss.updated_at
`;

const SUPPORT_STATUS_FILTERS = `
    FROM ${SCHEMA}.dim_support_status ss
    WHERE ss.deleted_at IS NULL
      AND ($1::text IS NULL OR ss.support_status = $1)
`;

export const do_get_many = async ({query = {}} = {}) => {
    const support_status = parse_optional_text(query.support_status);
    const {limit, offset} = parse_pagination(
        query.limit,
        query.offset,
    );

    const filter_params = [support_status];

    const {rows} = await db.query(
        `
        SELECT ${SUPPORT_STATUS_COLUMNS}
        ${SUPPORT_STATUS_FILTERS}
        ORDER BY ss.support_status ASC
        LIMIT $2 OFFSET $3
        `,
        [...filter_params, limit, offset],
    );

    const {rows: count_rows} = await db.query(
        `SELECT COUNT(*) AS total ${SUPPORT_STATUS_FILTERS}`,
        filter_params,
    );

    return {
        data: rows,
        pagination: build_pagination(count_rows[0].total, limit, offset, rows.length),
    };
};
