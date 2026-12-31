import {db, SCHEMA} from '../configuration/database.js';
import {
    parse_optional_text,
    parse_optional_bool,
    parse_optional_int,
    parse_pagination,
    parse_sort,
    build_pagination,
} from '../_library/functions/query_params.js';

const SKILL_COLUMNS = `
    s.skill_key,
    s.skill,
    s.skill_type_key,
    st.skill_type,
    s.is_proficient,
    s.is_visible_in_app_details,
    s.is_hidden,
    s.provide_disclaimer,
    s.created_at,
    s.updated_at
`;

const SKILL_JOINS = `
    FROM ${SCHEMA}.dim_skill s
    JOIN ${SCHEMA}.dim_skill_type st ON st.skill_type_key = s.skill_type_key
`;

// Hidden skills are never listed. $5 filters by the skill type's name rather than its key.
const SKILL_FILTERS = `
    WHERE s.deleted_at IS NULL
      AND s.is_hidden = false
      AND ($1::text    IS NULL OR s.skill = $1)
      AND ($2::int     IS NULL OR s.skill_type_key = $2)
      AND ($3::boolean IS NULL OR s.is_visible_in_app_details = $3)
      AND ($4::boolean IS NULL OR s.is_proficient = $4)
      AND ($5::text    IS NULL OR st.skill_type = $5)
`;

// ORDER BY cannot be parameterized, so the sort column is matched against this list
// before it is interpolated.
const SORTABLE_FIELDS = ['skill', 'skill_type', 'is_proficient', 'created_at', 'updated_at'];

const sort_expression = (field) => (field === 'skill_type' ? 'st.skill_type' : `s.${field}`);

export const do_get_many = async ({query = {}} = {}) => {
    const skill = parse_optional_text(query.skill);
    const skill_type_key = parse_optional_int(query.skill_type_key);
    const is_visible_in_app_details = parse_optional_bool(query.visible);
    const is_proficient = parse_optional_bool(query.proficient);
    const skill_type = parse_optional_text(query.skill_type);

    const {limit, offset} = parse_pagination(
        query.limit,
        query.offset,
    );
    const {field, direction} = parse_sort(
        query.sort,
        query.order,
        SORTABLE_FIELDS,
        'skill',
    );

    const filter_params = [skill, skill_type_key, is_visible_in_app_details, is_proficient, skill_type];

    const {rows} = await db.query(
        `
        SELECT ${SKILL_COLUMNS}
        ${SKILL_JOINS}
        ${SKILL_FILTERS}
        ORDER BY ${sort_expression(field)} ${direction}, s.skill_key ASC
        LIMIT $6 OFFSET $7
        `,
        [...filter_params, limit, offset],
    );

    const {rows: count_rows} = await db.query(
        `SELECT COUNT(*) AS total ${SKILL_JOINS} ${SKILL_FILTERS}`,
        filter_params,
    );

    return {
        data: rows,
        pagination: build_pagination(count_rows[0].total, limit, offset, rows.length),
    };
};
