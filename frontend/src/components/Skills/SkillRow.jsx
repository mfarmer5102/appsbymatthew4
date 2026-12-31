import SkillLink from './SkillLink';

/** A skill, linked to the projects that use it if there are any. */
const SkillRow = ({ skill, isUsed }) => (
  <li className="skill-row">
    {isUsed ? (
      <SkillLink skill={skill.skill} />
    ) : (
      <span>{skill.skill}</span>
    )}
  </li>
);

export default SkillRow;
