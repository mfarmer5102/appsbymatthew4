import {db, SCHEMA} from '../configuration/database.js';
import {
    parse_optional_text,
    parse_pagination,
    build_pagination,
} from '../_library/functions/query_params.js';

const SKILL_TYPE_COLUMNS = `
    st.skill_type_key,
    st.skill_type,
    st.created_at,
    st.updated_at
`;

const SKILL_TYPE_FILTERS = `
    FROM ${SCHEMA}.dim_skill_type st
    WHERE st.deleted_at IS NULL
      AND ($1::text IS NULL OR st.skill_type = $1)
`;

export const do_get_many = async ({query = {}} = {}) => {
    const skill_type = parse_optional_text(query.skill_type);
    const {limit, offset} = parse_pagination(
        query.limit,
        query.offset,
    );

    const filter_params = [skill_type];

    const {rows} = await db.query(
        `
        SELECT ${SKILL_TYPE_COLUMNS}
        ${SKILL_TYPE_FILTERS}
        ORDER BY st.skill_type ASC
        LIMIT $2 OFFSET $3
        `,
        [...filter_params, limit, offset],
    );

    const {rows: count_rows} = await db.query(
        `SELECT COUNT(*) AS total ${SKILL_TYPE_FILTERS}`,
        filter_params,
    );

    return {
        data: rows,
        pagination: build_pagination(count_rows[0].total, limit, offset, rows.length),
    };
};
