import { Link } from 'react-router-dom';

const MAX_BLOCKS = 12;

/** A skill with one block per project that uses it, linking to those projects. */
const SkillRow = ({ skill, onEdit }) => {
  const { count } = skill;
  const label = `${count} ${count === 1 ? 'project' : 'projects'}`;

  return (
    <li className="skill-row">
      {count > 0 ? (
        <Link to={`/applications?skill=${encodeURIComponent(skill.skill)}`} title={label}>
          <span className="skill-name">{skill.skill}</span>
          <span className="skill-blocks" aria-hidden="true">
            {Array.from({ length: Math.min(count, MAX_BLOCKS) }, (_, i) => <i key={i} />)}
          </span>
          <span className="sr-only">, {label}</span>
        </Link>
      ) : (
        <span className="skill-name">{skill.skill}</span>
      )}
      {onEdit && (
        <span className="skill-admin">
          {skill.is_hidden && <em>Hidden</em>}
          {!skill.is_proficient && <em>Not proficient</em>}
          <button type="button" className="text-button" onClick={() => onEdit(skill)}>
            Edit<span className="sr-only"> {skill.skill}</span>
          </button>
        </span>
      )}
    </li>
  );
};

export default SkillRow;
