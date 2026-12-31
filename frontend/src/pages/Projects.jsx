import { useMemo, useState } from 'react';
import { useLocation, useNavigationType, useSearchParams } from 'react-router-dom';
import PageHead from '../components/Layout/PageHead';
import LoadState from '../components/Layout/LoadState';
import Toast from '../components/Layout/Toast';
import ProjectCard from '../components/Projects/ProjectCard';
import ProjectForm from '../components/Admin/ProjectForm';
import { usePageMeta, usePortfolio, useSite } from '../context/contexts';
import { projectsMeta } from '../lib/seo';
import { countProjectsBySkill, filterProjects } from '../lib/projects';
import '../components/Projects/Projects.css';

const Projects = () => {
  usePageMeta(projectsMeta());
  const { projects, status } = usePortfolio();
  const { isAdminMode } = useSite();
  const [params, setParams] = useSearchParams();
  const { key, state } = useLocation();
  // Set only by clicking a skill: Back and reload are POP, and changing a filter drops the state.
  const pickedSkill = useNavigationType() === 'PUSH' ? state?.pickedSkill : null;
  const [editing, setEditing] = useState(null);
  // What is being typed. The address updates a beat later, which would drop fast
  // keystrokes if the box read from it, so it only does once focus has left.
  const [draft, setDraft] = useState(null);

  const filters = {
    q: draft ?? params.get('q') ?? '',
    skill: params.get('skill') ?? '',
    status: params.get('status') ?? '',
    sort: params.get('sort') ?? 'newest',
  };
  const isFiltered = Boolean(filters.q || filters.skill || filters.status);

  // Filters live in the address, so a filtered list can be linked to and survives Back.
  const setFilter = (name, value) => {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value) next.set(name, value);
        else next.delete(name);
        return next;
      },
      { replace: true },
    );
  };

  const options = useMemo(
    () => ({
      skills: [...countProjectsBySkill(projects)].sort(([a], [b]) => a.localeCompare(b)),
      statuses: [...new Set(projects.map((project) => project.support_status))].sort(),
    }),
    [projects],
  );

  const shown = filterProjects(projects, filters);

  return (
    <>
      <PageHead
        title="Projects"
        action={isAdminMode && status === 'ready' && (
          <button type="button" className="btn btn-primary" onClick={() => setEditing({})}>Add project</button>
        )}
      />
      <div className="wrap page">
        {status !== 'ready' ? <LoadState /> : (
          <>
            <form className="filters" role="search" onSubmit={(event) => event.preventDefault()}>
              <label className="grow">
                <span>Search</span>
                <input type="search" value={filters.q} placeholder="A name, tool or idea" onChange={(event) => { setDraft(event.target.value); setFilter('q', event.target.value); }} onBlur={() => setDraft(null)} />
              </label>
              <label>
                <span>Built with</span>
                <select value={filters.skill} onChange={(event) => setFilter('skill', event.target.value)}>
                  <option value="">Anything</option>
                  {options.skills.map(([skill, count]) => <option key={skill} value={skill}>{skill} ({count})</option>)}
                </select>
              </label>
              <label>
                <span>Status</span>
                <select value={filters.status} onChange={(event) => setFilter('status', event.target.value)}>
                  <option value="">Any</option>
                  {options.statuses.map((name) => <option key={name}>{name}</option>)}
                </select>
              </label>
              <label>
                <span>Order</span>
                <select value={filters.sort} onChange={(event) => setFilter('sort', event.target.value === 'oldest' ? 'oldest' : '')}>
                  <option value="newest">Newest first</option>
                  <option value="oldest">Oldest first</option>
                </select>
              </label>
            </form>

            <p className="result-count" role="status">
              {isFiltered ? `${shown.length} of ${projects.length} projects` : `${projects.length} projects`}
              {isFiltered && (
                <button type="button" className="text-button" onClick={() => { setDraft(null); setParams({}, { replace: true }); }}>Clear filters</button>
              )}
            </p>

            {shown.length > 0 ? (
              <div className="project-grid">
                {shown.map((project) => (
                  <ProjectCard key={project.application_key} project={project} onEdit={isAdminMode ? setEditing : undefined} />
                ))}
              </div>
            ) : (
              <p className="empty">{isFiltered ? 'No project matches all of that.' : 'No projects yet.'}</p>
            )}
          </>
        )}
      </div>
      {pickedSkill && status === 'ready' && <Toast key={key}>Showing projects that use <strong>{pickedSkill}</strong></Toast>}
      {editing && (
        <ProjectForm
          project={editing.application_key ? editing : null}
          onDone={() => setEditing(null)}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
};

export default Projects;
