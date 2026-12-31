import { Link } from 'react-router-dom';
import ProjectImage from './ProjectImage';
import { Status } from './ProjectMeta';
import { yearOf } from '../../lib/projects';

const ProjectCard = ({ project, onEdit }) => (
  <article className="project-card">
    <Link to={`/applications/${project.application_key}`} className="project-card-link">
      <ProjectImage project={project} />
      <h2>{project.title}</h2>
    </Link>
    <p className="meta">
      <span>{yearOf(project)}</span>
      <Status name={project.support_status} />
    </p>
    {project.description && <p className="clamp">{project.description}</p>}
    {onEdit && (
      <button type="button" className="btn btn-small" onClick={() => onEdit(project)}>
        Edit<span className="sr-only"> {project.title}</span>
      </button>
    )}
  </article>
);

export default ProjectCard;
