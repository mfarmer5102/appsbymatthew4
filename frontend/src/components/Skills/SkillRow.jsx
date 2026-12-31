import { Link } from 'react-router-dom';

/** A skill, linked to the projects that use it if there are any. */
const SkillRow = ({ skill, isUsed, onEdit }) => (
  <li className="skill-row">
    {isUsed ? (
      <Link to={`/applications?skill=${encodeURIComponent(skill.skill)}`}>{skill.skill}</Link>
    ) : (
      <span>{skill.skill}</span>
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

export default SkillRow;
