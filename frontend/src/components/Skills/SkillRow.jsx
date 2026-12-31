import SkillLink from './SkillLink';

/** A skill, linked to the projects that use it if there are any. */
const SkillRow = ({ skill, isUsed, onEdit }) => (
  <li className="skill-row">
    {isUsed ? (
      <SkillLink skill={skill.skill} />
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
