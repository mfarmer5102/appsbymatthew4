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

// The order a developer would describe a stack in. Types added later follow, A to Z.
const TYPE_ORDER = [
  'Language',
  'Front End Framework',
  'Back End Framework',
  'Database',
  'Cloud Technology',
  'Deployment Technology',
  'AI',
  'Data Science and Machine Learning',
  'Library',
  'ORM',
  'Operating System',
  'Other',
];
const typeRank = (type) => {
  if (type === 'Other') return TYPE_ORDER.length + 1;
  const index = TYPE_ORDER.indexOf(type);
  return index === -1 ? TYPE_ORDER.length : index;
};

/** Skills grouped by type, each group sorted by how many projects use the skill. */
export const groupSkills = (skills, counts = new Map()) => {
  const groups = new Map();
  for (const skill of skills) {
    const type = skill.skill_type || 'Other';
    if (!groups.has(type)) groups.set(type, []);
    groups.get(type).push({ ...skill, count: counts.get(skill.skill) ?? 0 });
  }
  return [...groups]
    .map(([type, items]) => ({
      type,
      skills: items.sort((a, b) => b.count - a.count || a.skill.localeCompare(b.skill)),
    }))
    .sort((a, b) => typeRank(a.type) - typeRank(b.type) || a.type.localeCompare(b.type));
};
