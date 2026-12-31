// Saves a finished copy of every public page, so search engines and link previews that do not
// run JavaScript still get its text, title and description. Run it after `npm run build`:
//
//   dist/index.html, dist/sitemap.xml       the home page, and the list of pages
//   dist-pages/applications.html, skills.html
//   dist-pages/applications/<key>           one per project
//
// The pages outside dist/ are uploaded under their exact address, with no .html, because
// CloudFront looks for an object by that name before it falls back to index.html. See
// .github/workflows/frontend-awsS3.yml.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build, loadEnv } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));
const api = loadEnv('production', root).VITE_API_BASE_URL;

const fetchAll = async (path) => {
  for (let attempt = 1; ; attempt += 1) {
    try {
      const response = await fetch(`${api}${path}?limit=200`, { signal: AbortSignal.timeout(30_000) });
      if (!response.ok) throw new Error(`${path} answered ${response.status}`);
      const { data } = await response.json();
      // Publishing empty pages would be worse than leaving the last good ones up.
      if (!data?.length) throw new Error(`${path} came back empty`);
      return data;
    } catch (error) {
      if (attempt === 4) throw error;
      await new Promise((resolve) => { setTimeout(resolve, attempt * 3000); });
    }
  }
};

const [projects, skills] = await Promise.all([fetchAll('/applications'), fetchAll('/skills')]);
const saved = { projects, skills };

await build({ root, logLevel: 'warn', build: { ssr: 'src/entry-server.jsx', outDir: 'dist-ssr' } });
const site = await import(new URL('../dist-ssr/entry-server.js', import.meta.url));

const template = await readFile(`${root}dist/index.html`, 'utf8');
const HEAD = /<!--head-->[\s\S]*<!--\/head-->/;
const ROOT = '<div id="root"></div>';
if (!HEAD.test(template) || !template.includes(ROOT)) {
  throw new Error('dist/index.html has no place for the page. Run `npm run build` first.');
}

const pageHtml = (meta) => {
  // CloudFront also answers unknown addresses with index.html. There, the saved page is the
  // wrong one, so it is cleared before it can show and React draws the right one.
  const guard = `<script>
      if ((location.pathname.replace(/\\/+$/, '') || '/') !== '${meta.path}') {
        document.getElementById('root').textContent = '';
        document.querySelectorAll('[data-seo]').forEach(function (tag) { tag.remove(); });
      }
    </script>`;
  const data = `<script type="application/json" id="saved-portfolio">${site.scriptSafe(JSON.stringify(saved))}</script>`;
  // Replacer functions, because "$" in the content would otherwise be read as a pattern.
  return template
    .replace(HEAD, () => site.headHtml(meta))
    .replace(ROOT, () => `<div id="root">${site.renderPage(meta.path, saved)}</div>\n    ${guard}\n    ${data}`);
};

await rm(`${root}dist-pages`, { recursive: true, force: true });
await mkdir(`${root}dist-pages/applications`, { recursive: true });
await Promise.all([
  writeFile(`${root}dist/index.html`, pageHtml(site.homeMeta())),
  writeFile(`${root}dist/sitemap.xml`, site.sitemapXml(projects)),
  writeFile(`${root}dist-pages/applications.html`, pageHtml(site.projectsMeta())),
  writeFile(`${root}dist-pages/skills.html`, pageHtml(site.skillsMeta())),
  ...projects.map((project) =>
    writeFile(`${root}dist-pages/applications/${project.application_key}`, pageHtml(site.projectMeta(project)))),
]);
console.log(`Saved ${projects.length + 3} pages and a sitemap.`);
