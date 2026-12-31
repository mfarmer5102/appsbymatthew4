// "Node.js" and "Node" are the same skill, and so are "MariaDB" and "Maria DB".
const to_words = (name) => name.toLowerCase().replace(/\.js\b/g, '').split(/[^a-z0-9+#]+/).filter(Boolean);
const squash = (name) => to_words(name).join('');

/**
 * Find the skills a name refers to. "Spark" finds "Apache Spark" and "PySpark", but "Java"
 * does not find "JavaScript": that is only offered as a close name, so the model can decide.
 *
 * @param {string} name
 * @param {Array<{skill_key: number, skill: string}>} skills
 * @returns {{matches: Array, close: Array}}
 */
export function match_skills(name, skills) {
    const wanted = squash(name);
    if (!wanted) return {matches: [], close: []};

    const wanted_words = ` ${to_words(name).join(' ')} `;
    const matches = skills.filter(({skill}) =>
        squash(skill) === wanted
        || ` ${to_words(skill).join(' ')} `.includes(wanted_words)
        || (wanted.length >= 3 && to_words(skill).some((word) => word.endsWith(wanted))));

    const close = matches.length > 0 || wanted.length < 3
        ? []
        : skills.filter(({skill}) => squash(skill).includes(wanted) || wanted.includes(squash(skill)));

    return {matches, close};
}
