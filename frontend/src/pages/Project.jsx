import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import PageHead from '../components/Layout/PageHead';
import LoadState from '../components/Layout/LoadState';
import ProjectImage from '../components/Projects/ProjectImage';
import Pipeline from '../components/Projects/Pipeline';
import SkillLink from '../components/Skills/SkillLink';
import ProjectForm from '../components/Admin/ProjectForm';
import { LiveLink, RepositoryLinks, Status } from '../components/Projects/ProjectMeta';
import NotFound from './NotFound';
import { usePageMeta, usePortfolio, useSite } from '../context/contexts';
import { projectMeta } from '../lib/seo';
import { byDate, formatDate, groupSkills, otherVersions, yearOf } from '../lib/projects';
import { PIPELINES } from '../content/pipelines';
import '../components/Projects/Projects.css';

const Project = () => {
  const { key } = useParams();
  const navigate = useNavigate();
  const { projects, skills, status, loadStatus } = usePortfolio();
  const { isAdminMode, openChat } = useSite();
  const [isEditing, setIsEditing] = useState(false);

  const project = projects.find((item) => String(item.application_key) === key);
  usePageMeta(project ? projectMeta(project) : null);

  const stack = useMemo(() => {
    if (!project) return [];
    const byName = new Map(skills.map((skill) => [skill.skill, skill]));
    return groupSkills(
      (project.skills ?? [])
        // A hidden skill is not in the public list, but a project that uses it still names it.
        .map((name) => byName.get(name) ?? { skill: name, skill_type: 'Other' })
        .filter((skill) => skill.is_visible_in_app_details !== false),
    );
  }, [project, skills]);

  // A project newer than the saved data only turns up once the load is done.
  if (status !== 'ready' || (!project && loadStatus !== 'ready')) {
    return (
      <>
        <PageHead title="Projects" />
        <div className="wrap page"><LoadState /></div>
      </>
    );
  }
  if (!project) return <NotFound />;

  const pipeline = PIPELINES[project.title];
  const versions = otherVersions(project, projects).sort(byDate);
  const timeline = [...projects].sort(byDate);
  const position = timeline.indexOf(project);
  const earlier = timeline[position - 1];
  const later = timeline[position + 1];

  return (
    <>
      <PageHead
        title={project.title}
        action={isAdminMode && (
          <button type="button" className="btn btn-primary" onClick={() => setIsEditing(true)}>Edit project</button>
        )}
      >
        <p className="meta">
          <span>{formatDate(project.publish_date)}</span>
          <Status name={project.support_status} />
        </p>
      </PageHead>

      <article className="wrap page">
        <div className="project-top">
          <div className="project-shot">
            <ProjectImage key={key} project={project} alt={`Screenshot of ${project.title}`} eager />
          </div>
          <div>
            <p className="project-description">{project.description || 'No description yet.'}</p>
            <div className="actions">
              <LiveLink project={project} />
              <button type="button" className="btn" onClick={() => openChat(`Tell me about ${project.title}.`)}>
                Ask about this project
              </button>
            </div>
            {project.repository_urls?.length > 0 && (
              <>
                <h2>Code</h2>
                <RepositoryLinks urls={project.repository_urls} />
              </>
            )}
          </div>
        </div>

        {pipeline && <Pipeline {...pipeline} />}

        {stack.length > 0 && (
          <section>
            <h2>Built with</h2>
            <dl className="stack">
              {stack.map((group) => (
                <div key={group.type}>
                  <dt>{group.type}</dt>
                  <dd>
                    {group.skills.map(({ skill }) => (
                      <SkillLink key={skill} skill={skill} />
                    ))}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        {versions.length > 0 && (
          <section>
            <h2>Other versions</h2>
            <ul className="versions">
              {versions.map((version) => (
                <li key={version.application_key}>
                  <Link to={`/applications/${version.application_key}`}>
                    <ProjectImage project={version} />
                    <strong>{version.title}</strong>
                  </Link>
                  <span>{yearOf(version)}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <nav className="neighbours" aria-label="More projects">
          {earlier && <Link to={`/applications/${earlier.application_key}`}><span>Before this</span>{earlier.title}</Link>}
          {later && <Link className="later" to={`/applications/${later.application_key}`}><span>After this</span>{later.title}</Link>}
        </nav>
      </article>

      {isEditing && (
        <ProjectForm
          project={project}
          onDone={() => setIsEditing(false)}
          onDeleted={() => navigate('/applications', { replace: true })}
          onClose={() => setIsEditing(false)}
        />
      )}
    </>
  );
};

export default Project;
