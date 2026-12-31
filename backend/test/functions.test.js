// Pure logic behind the chat: splitting text, matching skill names, spotting project names.
import {describe, test} from 'node:test';
import assert from 'node:assert/strict';

import {mentions_title} from '../src/_library/functions/mentions.js';
import {split_markdown} from '../src/_library/functions/passages.js';
import {match_skills} from '../src/_library/functions/skill_names.js';

describe('split_markdown', () => {
    test('keeps each section under its own heading', () => {
        assert.deepEqual(split_markdown('Intro.\n\n# A\nOne.\n\nTwo.\n\n## B ##\n\n```\n# not a heading\n```'), [
            {heading: null, text: 'Intro.'},
            {heading: 'A', text: 'One.\n\nTwo.'},
            {heading: 'B', text: '```\n# not a heading\n```'},
        ]);
    });

    test('never exceeds the limit and loses no words', () => {
        const words = (text) => text.split(/\s+/).join('');
        const source = [
            'A sentence here. '.repeat(20), 'word '.repeat(60), 'x'.repeat(250), '- item\n'.repeat(40),
        ].join('\n\n').trim();
        const passages = split_markdown(source, 100);
        assert.ok(passages.every(({text}) => text.length <= 100));
        assert.equal(passages.map(({text}) => words(text)).join(''), words(source));
    });

    test('empty text has no passages', () => assert.deepEqual(split_markdown(' \n\n '), []));
});

describe('match_skills', () => {
    const skills = ['Apache Spark', 'PySpark', 'JavaScript', 'PostgreSQL', 'MongoDB', 'Maria DB', 'Node', 'SciKit Learn', 'Socket IO']
        .map((skill, skill_key) => ({skill, skill_key}));
    const names = (list) => list.map(({skill}) => skill);

    for (const [asked, matches, close] of [
        ['spark', ['Apache Spark', 'PySpark'], []],
        ['Java', [], ['JavaScript']],
        ['Postgres', [], ['PostgreSQL']],
        ['Node.js', ['Node'], []],
        ['MariaDB', ['Maria DB'], []],
        ['scikit-learn', ['SciKit Learn'], []],
        ['Go', [], []],
        ['Snowflake', [], []],
        ['?', [], []],
    ]) {
        test(asked, () => {
            const found = match_skills(asked, skills);
            assert.deepEqual([names(found.matches), names(found.close)], [matches, close]);
        });
    }
});

describe('mentions_title', () => {
    for (const [text, title, expected] of [
        ['He built **Verdantime II**.', 'Verdantime II', true],
        ['He built Verdantime II.', 'Verdantime I', false],
        ['Verdantime I, II, and III use Spark.', 'Verdantime III', true],
        ['Verdantime I and II', 'Verdantime III', false],
        ['AppsByMatthew III is on AWS.', 'AppsByMatthew III (AWS Version)', true],
        ['AppsByMatthew II (GCP Version) and III', 'AppsByMatthew III (AWS Version)', true],
        ['Verdantime I is older', 'Verdantime I', true],
        ['The Smart Budget app', 'Smart Budget', true],
        ['Smart Budgeting', 'Smart Budget', false],
    ]) {
        test(`"${text}" ${expected ? 'names' : 'does not name'} ${title}`, () =>
            assert.equal(mentions_title(text, title), expected));
    }
});
