import {db, SCHEMA} from '../configuration/database.js';
import {match_skills} from '../_library/functions/skill_names.js';
import {APPLICATION_COLUMNS, APPLICATION_JOINS} from './applications.js';

const MAX_PROJECTS = 25;

// $1 holds one array of skill keys per requested skill. A project needs a key from every
// array, or from any of them.
const FILTERS = `
    WHERE a.deleted_at IS NULL
      AND ($1::jsonb IS NULL OR (
          SELECT CASE WHEN $2::boolean THEN bool_and(has_skill) ELSE bool_or(has_skill) END
          FROM (
              SELECT EXISTS (
                  SELECT 1 FROM ${SCHEMA}.bridge_application_skill b
                  WHERE b.application_key = a.application_key
                    AND wanted.skill_keys @> to_jsonb(b.skill_key)
              ) AS has_skill
              FROM jsonb_array_elements($1::jsonb) AS wanted(skill_keys)
          ) AS per_skill
      ))
      AND ($3::text IS NULL OR ss.support_status ILIKE $3)
      AND ($4::int  IS NULL OR a.publish_date >= make_date($4, 1, 1))
      AND ($5::int  IS NULL OR a.publish_date <  make_date($5 + 1, 1, 1))
      AND ($6::text IS NULL OR strpos(lower(a.title), lower($6)) > 0)
      AND ($7::text IS NULL OR EXISTS (
          SELECT 1
          FROM ${SCHEMA}.bridge_application_skill b
          JOIN ${SCHEMA}.dim_skill s ON s.skill_key = b.skill_key AND s.deleted_at IS NULL
          JOIN ${SCHEMA}.dim_skill_type st ON st.skill_type_key = s.skill_type_key AND st.deleted_at IS NULL
          WHERE b.application_key = a.application_key
            AND strpos(lower(st.skill_type), lower($7)) > 0
      ))
`;

/**
 * Exact counts and filters, which similarity search cannot give however good it is.
 */
export async function find_projects({
    skills, match_all_skills, skill_category, support_status, published_from_year, published_to_year, title_contains,
}) {
    const skill_notes = [];
    let skill_groups = null;

    if (skills?.length > 0) {
        const {rows: known_skills} = await db.query(
            `SELECT skill_key, skill FROM ${SCHEMA}.dim_skill WHERE deleted_at IS NULL ORDER BY skill`,
        );
        skill_groups = skills.map((name) => {
            const {matches, close} = match_skills(name, known_skills);
            skill_notes.push(matches.length > 0
                ? {asked: name, matched: matches.map(({skill}) => skill)}
                : {asked: name, matched: [], close_names: close.slice(0, 5).map(({skill}) => skill)});
            return matches.map(({skill_key}) => skill_key);
        });
    }

    const params = [
        skill_groups && JSON.stringify(skill_groups),
        match_all_skills === true,
        support_status ?? null,
        published_from_year ?? null,
        published_to_year ?? null,
        title_contains ?? null,
        skill_category ?? null,
    ];

    const [{rows}, {rows: [{total}]}] = await Promise.all([
        db.query(
            `SELECT ${APPLICATION_COLUMNS} ${APPLICATION_JOINS} ${FILTERS}
             ORDER BY a.publish_date DESC, a.application_key DESC LIMIT ${MAX_PROJECTS}`,
            params,
        ),
        db.query(`SELECT COUNT(*) AS total ${APPLICATION_JOINS} ${FILTERS}`, params),
    ]);

    return {total, projects: rows, skills: skill_notes};
}

/**
 * Skills by category, with how many live projects use each. Hidden skills are left out.
 */
export async function list_skills({skill_type}) {
    const {rows} = await db.query(
        `
        SELECT st.skill_type, s.skill, COUNT(a.application_key) AS projects
        FROM ${SCHEMA}.dim_skill s
        JOIN ${SCHEMA}.dim_skill_type st ON st.skill_type_key = s.skill_type_key
        LEFT JOIN ${SCHEMA}.bridge_application_skill b ON b.skill_key = s.skill_key
        LEFT JOIN ${SCHEMA}.dim_application a
            ON a.application_key = b.application_key AND a.deleted_at IS NULL
        WHERE s.deleted_at IS NULL AND NOT s.is_hidden AND st.deleted_at IS NULL
          AND ($1::text IS NULL OR strpos(lower(st.skill_type), lower($1)) > 0)
        GROUP BY st.skill_type, s.skill
        ORDER BY st.skill_type, COUNT(a.application_key) DESC, s.skill
        `,
        [skill_type ?? null],
    );
    return rows;
}
