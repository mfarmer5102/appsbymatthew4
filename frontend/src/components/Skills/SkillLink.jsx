import { Link } from 'react-router-dom';

/** A skill's name, linked to the projects that use it. The page says so when it opens. */
const SkillLink = ({ skill }) => (
  <Link to={`/applications?skill=${encodeURIComponent(skill)}`} state={{ pickedSkill: skill }}>{skill}</Link>
);

export default SkillLink;
