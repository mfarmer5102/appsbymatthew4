import {list_career} from './career.js';
import {search_passages} from './passages.js';
import {find_projects, list_skills} from './portfolio_lookup.js';

/**
 * What the chat model can look up. Each tool runs fixed, read-only SQL with the model's
 * arguments as parameters; the model never writes a query. Only public content is reachable.
 *
 * `run` returns `result`, which the model reads; `projects`, the ones it involved, for the
 * sources and the log; and optionally `usage` and timings.
 */
const nullable = (type, description) => ({type: [type, 'null'], description});

const TOOLS = {
    search_passages: {
        description: 'Search what is written about the projects, by meaning and keyword. Use it for what a '
            + 'project does, how or why something was built, and anything not covered by the other tools. '
            + 'It returns only the best few passages, so on its own it misses projects when the visitor '
            + 'asks which ones, what all, or how many.',
        properties: {
            query: {type: 'string', description: 'A self-contained search. Name the project if the visitor means one.'},
        },
        run: async ({query}) => {
            const {passages, ...measured} = await search_passages(query);
            return {
                ...measured,
                result: {passages: passages.map(({title, passage_text}) => ({project: title, text: passage_text}))},
                projects: passages.map(({application_key, title, score}) => ({application_key, title, score})),
            };
        },
    },
    find_projects: {
        description: 'Count, list and filter projects exactly, newest first. Use it for how many, which ones, '
            + 'newest or oldest, and the facts of a named project. For a theme such as AI or data '
            + 'engineering, filter by skill_category. Filters combine; leave the rest null. '
            + '"total" is the full count even when fewer projects are listed.',
        properties: {
            skills: {
                type: ['array', 'null'],
                items: {type: 'string'},
                description: 'Technologies by their full names, such as "PostgreSQL" or "Apache Spark". A shared '
                    + 'first part finds a whole family: "AWS" or "Google Cloud".',
            },
            match_all_skills: nullable('boolean', 'True to require every skill. Otherwise any one is enough.'),
            skill_category: nullable('string', 'Part of a skill category: "AI", "Data Engineering", "Databases", '
                + '"Cloud", "Front End", "Back End" or "Languages". Finds projects with any skill in it.'),
            support_status: {
                type: ['string', 'null'],
                enum: ['Active', 'Inactive', 'Discontinued', 'Experimental', null],
            },
            published_from_year: nullable('integer', 'First year, inclusive.'),
            published_to_year: nullable('integer', 'Last year, inclusive.'),
            title_contains: nullable('string', 'Part of the title, such as "Verdantime".'),
        },
        run: async (filters) => {
            const {total, projects, skills} = await find_projects(filters);
            return {
                result: {
                    total,
                    ...(skills.length > 0 && {skills}),
                    projects: projects.map((project) => ({
                        title: project.title,
                        description: project.description,
                        skills: project.skills.join(', '),
                        status: project.support_status,
                        published: project.publish_date,
                        live_site: project.deployed_url,
                        repositories: project.repository_urls,
                    })),
                },
                // Found by an exact filter, so there is no similarity to report.
                projects: projects.map(({application_key, title}) => ({application_key, title, score: 1})),
            };
        },
    },
    list_skills: {
        description: 'List the skills Matthew has, by category, with how many projects use each. A skill with '
            + '0 projects is one he has used outside this portfolio.',
        properties: {
            skill_type: nullable('string', 'Part of a category name, such as "Database", "Cloud" or "AI".'),
        },
        run: async (filters) => {
            const by_type = {};
            for (const {skill_type, skill, projects} of await list_skills(filters)) {
                (by_type[skill_type] ??= []).push(`${skill} (${projects})`);
            }
            return {result: by_type, projects: []};
        },
    },
    get_work_history: {
        description: 'Matthew\'s jobs and education, newest first: employers, titles, dates and what he did. '
            + 'Use it for any question about his career, employers, experience at work, degree or training. '
            + 'It does not cover his personal projects.',
        properties: {},
        run: async () => {
            const entries = await list_career();
            const of_type = (type) => entries
                .filter(({entry_type}) => entry_type === type)
                .map(({entry_type, ...entry}) => entry);
            return {result: {jobs: of_type('job'), education: of_type('education')}, projects: []};
        },
    },
};

export const TOOL_DEFINITIONS = Object.entries(TOOLS).map(([name, {description, properties}]) => ({
    type: 'function',
    name,
    description,
    strict: true,
    parameters: {type: 'object', properties, required: Object.keys(properties), additionalProperties: false},
}));

/**
 * Run one tool call from the model. Never throws: the model is told a lookup failed, and can
 * still answer from the others.
 */
export async function run_tool_call({name, arguments: raw_arguments}) {
    const started_at = Date.now();
    let args = null;
    let outcome;
    try {
        args = JSON.parse(raw_arguments);
        outcome = await TOOLS[name].run(args);
    } catch (error) {
        console.error(`Chat tool ${name} failed:`, error.message);
        outcome = {result: {error: 'This lookup failed.'}, projects: [], failed: true};
    }
    return {...outcome, name, arguments: args, ms: Date.now() - started_at};
}
