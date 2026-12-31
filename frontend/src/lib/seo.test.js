import test from 'node:test';
import assert from 'node:assert/strict';
import { headHtml, homeMeta, projectMeta, sitemapXml, unlistedMeta } from './seo.js';

const project = {
  application_key: 7,
  title: 'Gallery "I"',
  description: 'A </script><b>list</b>',
  publish_date: '2020-03-06',
  updated_at: '2026-01-02T03:04:05Z',
  image_filename: 'gallery.png',
  skills: ['React'],
};

test('a project describes itself, and its text cannot break out of the page', () => {
  const html = headHtml(projectMeta(project));
  assert.match(html, /<title>Gallery &quot;I&quot; \| Apps by Matthew<\/title>/);
  assert.match(html, /rel="canonical" href="https:\/\/www\.appsbymatthew\.com\/applications\/7"/);
  assert.match(html, /og:image" content="https:\/\/[^"]+gallery\.png"/);
  assert.equal(html.match(/<\/script>/g).length, 1);
  const json = /ld\+json">(.*)<\/script>/.exec(html)[1];
  assert.equal(JSON.parse(json)['@graph'][0].description, project.description);
});

test('search data uses the first name only', () => {
  assert.doesNotMatch(headHtml(homeMeta()) + headHtml(projectMeta(project)), /Matthew Farmer/);
});

test('an unlisted page asks not to be indexed and claims no address', () => {
  const html = headHtml(unlistedMeta('Page not found'));
  assert.match(html, /noindex/);
  assert.doesNotMatch(html, /canonical/);
});

test('the sitemap lists every page', () => {
  const xml = sitemapXml([project]);
  assert.equal(xml.match(/<url>/g).length, 4);
  assert.match(xml, /applications\/7<\/loc><lastmod>2026-01-02</);
});
