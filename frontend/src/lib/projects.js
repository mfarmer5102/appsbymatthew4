// Everything the pages work out from the API's records. Pure functions, no React.

const IMAGE_BASE_URL =
  'https://mfarmer5102-public.s3.us-east-1.amazonaws.com/application_data/apps_by_matthew/application_thumbnails/';
const OWN_HOST = /^(www\.)?appsbymatthew\.com$/i;

const toAbsoluteUrl = (url) => (/^https?:\/\//i.test(url) ? url : `https://${url}`);

export const imageUrl = (filename) => {
  if (!filename) return null;
  return /^https?:\/\//i.test(filename) ? filename : IMAGE_BASE_URL + filename;
};

/** Where the app can be opened, or null. Older versions of this site point back here. */
export const liveUrl = (project) => {
  if (!project.deployed_url) return null;
  try {
    const url = new URL(toAbsoluteUrl(project.deployed_url));
    return OWN_HOST.test(url.hostname) ? null : url.href;
  } catch {
    return null;
  }
};

/** 'https://bitbucket.org/me/thing/src/master/' -> { host: 'bitbucket.org', name: 'thing' } */
export const describeRepository = (url) => {
  try {
    const { hostname, pathname } = new URL(toAbsoluteUrl(url));
    const [, name] = pathname.split('/').filter(Boolean);
    return { host: hostname.replace(/^www\./, ''), name: name || hostname };
  } catch {
    return { host: '', name: url };
  }
};

export const yearOf = (project) => String(project.publish_date ?? '').slice(0, 4);

/**
 * Format a 'YYYY-MM-DD' date. `new Date('2025-06-07')` is UTC midnight, which shows as
 * the day before anywhere behind UTC, so the Date is built from its parts instead.
 */
export const formatDate = (value) => {
  const [year, month, day] = String(value ?? '').slice(0, 10).split('-').map(Number);
  if (!year || !month || !day) return 'No date';
  return new Date(year, month - 1, day).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
};

/** 'AppsByMatthew III (AWS Version)' and 'AppsByMatthew I' share the family 'appsbymatthew'. */
const familyOf = (title = '') => title.replace(/\s+[IVX]+(\s+\(.*\))?$/, '').trim().toLowerCase();

export const otherVersions = (project, projects) =>
  projects.filter(
    (other) =>
      other.application_key !== project.application_key &&
      familyOf(other.title) === familyOf(project.title),
  );

export const byDate = (a, b) =>
  String(a.publish_date).localeCompare(String(b.publish_date)) ||
  a.application_key - b.application_key;

/**
 * Where the home page's timeline opens: the newest project that is not a version of this site,
 * which the visitor is already looking at. Expects oldest first; -1 when there are none.
 */
export const openingIndex = (timeline) => {
  const index = timeline.findLastIndex((project) => familyOf(project.title) !== 'appsbymatthew');
  return index === -1 ? timeline.length - 1 : index;
};

export const filterProjects = (projects, { q = '', skill = '', status = '', sort = 'newest' }) => {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = projects.filter((project) => {
    const text = [project.title, project.description, ...(project.skills ?? [])]
      .join(' ')
      .toLowerCase();
    return (
      words.every((word) => text.includes(word)) &&
      (!skill || project.skills?.includes(skill)) &&
      (!status || project.support_status === status)
    );
  });
  matches.sort(byDate);
  return sort === 'oldest' ? matches : matches.reverse();
};

export const countProjectsBySkill = (projects) => {
  const counts = new Map();
  for (const project of projects) {
    for (const skill of project.skills ?? []) counts.set(skill, (counts.get(skill) ?? 0) + 1);
  }
  return counts;
};

// What a recruiter for data work looks for comes first. Types added later follow, A to Z.
const TYPE_ORDER = [
  'Data Engineering',
  'Databases',
  'AI and Machine Learning',
  'Languages',
  'Cloud and Deployment',
  'Back End',
  'Front End',
  'Other',
];
const typeRank = (type) => {
  if (type === 'Other') return TYPE_ORDER.length + 1;
  const index = TYPE_ORDER.indexOf(type);
  return index === -1 ? TYPE_ORDER.length : index;
};

/** Skills grouped by type, A to Z within each. */
export const groupSkills = (skills) => {
  const groups = new Map();
  for (const skill of skills) {
    const type = skill.skill_type || 'Other';
    if (!groups.has(type)) groups.set(type, []);
    groups.get(type).push(skill);
  }
  return [...groups]
    .map(([type, items]) => ({
      type,
      skills: items.sort((a, b) => a.skill.localeCompare(b.skill)),
    }))
    .sort((a, b) => typeRank(a.type) - typeRank(b.type) || a.type.localeCompare(b.type));
};
