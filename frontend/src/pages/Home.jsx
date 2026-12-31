import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import World from '../components/World/World';
import LoadState from '../components/Layout/LoadState';
import { LiveLink, Status } from '../components/Projects/ProjectMeta';
import { usePageTitle, usePortfolio, useSite } from '../context/contexts';
import { byDate, formatDate, yearOf } from '../lib/projects';
import { SUGGESTED_QUESTIONS } from '../lib/chat';
import spriteImage from '../assets/sprite.png';
import './Home.css';

const Home = () => {
  usePageTitle('');
  const { projects, status } = usePortfolio();
  const { openChat } = useSite();
  const [chosen, setChosen] = useState(null);

  const timeline = useMemo(() => [...projects].sort(byDate), [projects]);

  // Open on the newest project, at the right-hand end of the timeline.
  const index = Math.min(chosen ?? timeline.length - 1, timeline.length - 1);
  const project = timeline[index];

  return (
    <>
      <World projects={timeline} index={Math.max(index, 0)} onChange={setChosen}>
        <h1>I’m Matthew. I build web apps, front to back.</h1>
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
