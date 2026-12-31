// What search engines and link previews are told about each page. The same tags are written
// into the saved copy of a page at deploy time and kept current as visitors move around.
import { GITHUB_URL, LINKEDIN_URL } from '../content/profiles.js';
import { imageUrl } from './projects.js';

export const SITE_URL = 'https://www.appsbymatthew.com';
const SITE_NAME = 'Apps by Matthew';
const DEFAULT_IMAGE = `${SITE_URL}/og.png`;
const PERSON_ID = `${SITE_URL}/#matthew`;

// First name only, like the rest of the site.
const PERSON = {
  '@type': 'Person',
  '@id': PERSON_ID,
  name: 'Matthew',
  jobTitle: 'Data Engineer',
  url: `${SITE_URL}/`,
  sameAs: [LINKEDIN_URL, GITHUB_URL],
  knowsAbout: ['Data engineering', 'Apache Spark', 'MongoDB', 'SQL Server', 'Argo Workflows', 'Artificial intelligence'],
};

export const homeMeta = () => ({
  title: `Matthew, data engineer | ${SITE_NAME}`,
  description:
    'Matthew is a data engineer who builds it all. See his Spark pipelines, AI tools and apps, and ask the site’s assistant about any of them.',
  path: '/',
  structuredData: [
    { '@type': 'WebSite', '@id': `${SITE_URL}/#website`, name: SITE_NAME, url: `${SITE_URL}/`, author: { '@id': PERSON_ID } },
    { '@type': 'ProfilePage', url: `${SITE_URL}/`, mainEntity: { '@id': PERSON_ID } },
    PERSON,
  ],
});

export const projectsMeta = () => ({
  title: `Projects | ${SITE_NAME}`,
  description:
    'Every project Matthew has built, from Spark data pipelines to AI tools and full web apps. Search them by name, tool or status.',
  path: '/applications',
});

export const skillsMeta = () => ({
  title: `Skills | ${SITE_NAME}`,
  description:
    'The tools Matthew uses to move data, build with AI and ship apps, with links to the projects that use them.',
  path: '/skills',
});

export const projectMeta = (project) => {
  const path = `/applications/${project.application_key}`;
  const image = imageUrl(project.image_filename);
  return {
    title: `${project.title} | ${SITE_NAME}`,
    description: project.description || `${project.title}, a project by Matthew.`,
    path,
    image,
    structuredData: [
      {
        '@type': 'CreativeWork',
        name: project.title,
        description: project.description || undefined,
        url: SITE_URL + path,
        image: image ?? undefined,
        datePublished: project.publish_date?.slice(0, 10),
        keywords: project.skills?.join(', ') || undefined,
        author: { '@type': 'Person', '@id': PERSON_ID, name: PERSON.name, url: PERSON.url },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Projects', item: `${SITE_URL}/applications` },
          { '@type': 'ListItem', position: 2, name: project.title, item: SITE_URL + path },
        ],
      },
    ],
  };
};

/** For pages that should stay out of search, such as addresses with nothing at them. */
export const unlistedMeta = (title) => ({ title: `${title} | ${SITE_NAME}`, isUnlisted: true });

/** The tags for a page, other than its title, as [tag name, attributes, text]. */
export const headTags = ({ title, description, path, image, isUnlisted, structuredData }) => {
  if (isUnlisted) return [['meta', { name: 'robots', content: 'noindex' }]];
  const url = SITE_URL + path;
  const tags = [
    ['meta', { name: 'description', content: description }],
    ['link', { rel: 'canonical', href: url }],
    ['meta', { property: 'og:type', content: 'website' }],
    ['meta', { property: 'og:site_name', content: SITE_NAME }],
    ['meta', { property: 'og:title', content: title }],
    ['meta', { property: 'og:description', content: description }],
    ['meta', { property: 'og:url', content: url }],
    ['meta', { property: 'og:image', content: image || DEFAULT_IMAGE }],
    ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
  ];
  if (structuredData) {
    const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': structuredData });
    tags.push(['script', { type: 'application/ld+json' }, scriptSafe(json)]);
  }
  return tags;
};

/** JSON that cannot close the script element it is written into. */
export const scriptSafe = (json) => json.replace(/</g, '\\u003c');

const escapeHtml = (text) =>
  String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const headHtml = (meta) => [
  `<title>${escapeHtml(meta.title)}</title>`,
  ...headTags(meta).map(([tag, attributes, text]) => {
    const written = Object.entries(attributes).map(([name, value]) => ` ${name}="${escapeHtml(value)}"`).join('');
    return `<${tag} data-seo${written}>${tag === 'script' ? `${text}</script>` : ''}`;
  }),
].join('\n    ');

/** The same tags, for a page reached without a full load. */
export const applyHead = (meta) => {
  document.title = meta.title;
  document.querySelectorAll('[data-seo]').forEach((element) => element.remove());
  for (const [tag, attributes, text] of headTags(meta)) {
    const element = document.createElement(tag);
    element.setAttribute('data-seo', '');
    for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
    if (text) element.textContent = text;
    document.head.append(element);
  }
};

export const sitemapXml = (projects) => {
  const day = (project) => String(project.updated_at ?? project.publish_date ?? '').slice(0, 10);
  const newest = projects.map(day).sort().at(-1);
  const pages = [
    ['/', newest],
    ['/applications', newest],
    ['/skills'],
    ...projects.map((project) => [`/applications/${project.application_key}`, day(project)]),
  ];
  const urls = pages.map(([path, changed]) =>
    `  <url><loc>${SITE_URL}${path}</loc>${changed ? `<lastmod>${changed}</lastmod>` : ''}</url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>
`;
};
