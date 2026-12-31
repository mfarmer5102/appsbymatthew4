import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import World from '../components/World/World';
import SkillRow from '../components/Skills/SkillRow';
import LoadState from '../components/Layout/LoadState';
import { LiveLink, Status } from '../components/Projects/ProjectMeta';
import { usePageTitle, usePortfolio, useSite } from '../context/contexts';
import { byDate, countProjectsBySkill, formatDate, groupSkills, yearOf } from '../lib/projects';
import { SUGGESTED_QUESTIONS } from '../lib/chat';
import spriteImage from '../assets/sprite.png';
import './Home.css';

const SKILLS_PER_GROUP = 5;
const GROUPS_SHOWN = 6;

const Home = () => {
  usePageTitle('');
  const { projects, skills, status } = usePortfolio();
  const { openChat } = useSite();
  const [chosen, setChosen] = useState(null);

  const timeline = useMemo(() => [...projects].sort(byDate), [projects]);
  const groups = useMemo(
    () =>
      groupSkills(skills, countProjectsBySkill(projects))
        .filter((group) => group.type !== 'Other')
        .map((group) => ({ ...group, skills: group.skills.filter((skill) => skill.count > 0).slice(0, SKILLS_PER_GROUP) }))
        .filter((group) => group.skills.length > 0)
        .slice(0, GROUPS_SHOWN),
    [skills, projects],
  );

  // Open on the newest project, at the right-hand end of the timeline.
  const index = Math.min(chosen ?? timeline.length - 1, timeline.length - 1);
  const project = timeline[index];

  return (
    <>
      <World projects={timeline} index={Math.max(index, 0)} onChange={setChosen}>
        <h1>I’m Matthew Farmer. I build web apps, front to back.</h1>
        <p>
          {project
            ? `Here are ${timeline.length} of them, going back to ${yearOf(timeline[0])}. Pick a stop and I’ll run you there.`
            : 'Pick a stop and I’ll run you there.'}
        </p>
      </World>

      {!project && status !== 'ready' && <LoadState />}

      {project && (
        <section className="wrap spotlight" aria-live="polite">
          <div>
            <h2>{project.title}</h2>
            <p className="meta">
              <span>{formatDate(project.publish_date)}</span>
              <Status name={project.support_status} />
            </p>
          </div>
          <div>
            <p>{project.description}</p>
            <div className="actions">
              <LiveLink project={project} />
              <Link className="btn" to={`/applications/${project.application_key}`}>See how it’s built</Link>
              <Link to="/applications">All projects</Link>
            </div>
          </div>
        </section>
      )}

      {groups.length > 0 && (
        <section className="band-tint">
          <div className="wrap">
            <h2>What I reach for</h2>
            <p className="lede">Each block is a project that uses it. Choose one to see which.</p>
            <div className="toolbox">
              {groups.map((group) => (
                <div key={group.type}>
                  <h3>{group.type}</h3>
                  <ul>{group.skills.map((skill) => <SkillRow key={skill.skill_key} skill={skill} />)}</ul>
                </div>
              ))}
            </div>
            <Link to="/skills">All {skills.length} skills</Link>
          </div>
        </section>
      )}

      <section className="ask">
        <div className="wrap">
          <img src={spriteImage} alt="" width="376" height="276" />
          <div>
            <h2>Rather just ask?</h2>
            <p>My AI assistant has read up on every project here.</p>
            <div className="actions">
              {SUGGESTED_QUESTIONS.map((question) => (
                <button key={question} type="button" className="btn" onClick={() => openChat(question)}>{question}</button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

export default Home;
