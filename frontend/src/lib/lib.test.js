import test from 'node:test';
import assert from 'node:assert/strict';
import {
  countProjectsBySkill, describeRepository, filterProjects, formatDate, groupSkills, liveUrl, openingIndex, otherVersions,
} from './projects.js';
import { parseInline, parseMarkdown } from './markdown.js';

const projects = [
  { application_key: 1, title: 'Gallery I', description: 'A list', publish_date: '2020-03-06', support_status: 'Active', skills: ['React', 'Node'] },
  { application_key: 2, title: 'Gallery III (AWS Version)', publish_date: '2025-05-30', support_status: 'Inactive', skills: ['React'] },
  { application_key: 3, title: 'Calendar I', description: null, publish_date: '2021-01-01', support_status: 'Active', skills: null },
];
const keys = (list) => list.map((project) => project.application_key);

test('a date shows as the day it names, in any timezone', () => {
  assert.equal(formatDate('2025-06-07'), 'June 7, 2025');
  assert.equal(formatDate(null), 'No date');
});

test('projects filter by every word, skill and status, newest first', () => {
  assert.deepEqual(keys(filterProjects(projects, {})), [2, 3, 1]);
  assert.deepEqual(keys(filterProjects(projects, { sort: 'oldest' })), [1, 3, 2]);
  assert.deepEqual(keys(filterProjects(projects, { q: 'NODE list' })), [1]);
  assert.deepEqual(keys(filterProjects(projects, { skill: 'React', status: 'Inactive' })), [2]);
});

test('versions of one app find each other', () => {
  assert.deepEqual(keys(otherVersions(projects[0], projects)), [2]);
  assert.deepEqual(keys(otherVersions(projects[2], projects)), []);
});

test('links back to this site are not offered as an app to open', () => {
  assert.equal(liveUrl({ deployed_url: 'www.appsbymatthew.com' }), null);
  assert.equal(liveUrl({ deployed_url: 'www.example.com' }), 'https://www.example.com/');
  assert.equal(liveUrl({ deployed_url: null }), null);
});

test('repositories are named from their URL', () => {
  assert.deepEqual(describeRepository('https://bitbucket.org/me/thing/src/master/'), { host: 'bitbucket.org', name: 'thing' });
});

test('skills group with data work first, A to Z within a type', () => {
  const skills = [
    { skill: 'Git', skill_type: 'Other' },
    { skill: 'Vue', skill_type: 'Front End' },
    { skill: 'React', skill_type: 'Front End' },
    { skill: 'Apache Spark', skill_type: 'Data Engineering' },
    { skill: 'Quux', skill_type: 'Brand New Type' },
  ];
  const groups = groupSkills(skills);
  assert.deepEqual(groups.map((group) => group.type), ['Data Engineering', 'Front End', 'Brand New Type', 'Other']);
  assert.deepEqual(groups[1].skills.map(({ skill }) => skill), ['React', 'Vue']);
});

test('projects are counted per skill', () => {
  assert.deepEqual([...countProjectsBySkill(projects)], [['React', 2], ['Node', 1]]);
});

test('chat Markdown becomes blocks', () => {
  assert.deepEqual(parseMarkdown('Hello\nthere\n\n- one\n\n- two\n\n2. second'), [
    { type: 'paragraph', text: 'Hello there' },
    { type: 'list', ordered: false, start: 1, items: ['one', 'two'] },
    { type: 'list', ordered: true, start: 2, items: ['second'] },
  ]);
});

test('only http links become links, without trailing punctuation', () => {
  assert.deepEqual(parseInline('See https://a.dev.'), [
    { type: 'text', text: 'See ' },
    { type: 'link', text: 'https://a.dev', href: 'https://a.dev' },
    { type: 'text', text: '.' },
  ]);
  assert.equal(parseInline('[x](javascript:alert(1))').some((token) => token.type === 'link'), false);
});

test('the home page opens on the newest project that is not this site', () => {
  const site = [{ title: 'AppsByMatthew III (AWS Version)' }, { title: 'AppsByMatthew IV' }];
  assert.equal(openingIndex([site[0], ...projects, site[1]]), 3);
  assert.equal(openingIndex([...site, projects[0]]), 2);
  assert.equal(openingIndex(site), 1);
  assert.equal(openingIndex([]), -1);
});
