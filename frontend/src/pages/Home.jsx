import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import World from '../components/World/World';
import LoadState from '../components/Layout/LoadState';
import { LiveLink, Status } from '../components/Projects/ProjectMeta';
import { usePageMeta, usePortfolio, useSite } from '../context/contexts';
import { homeMeta } from '../lib/seo';
import { byDate, formatDate, openingIndex } from '../lib/projects';
import { SUGGESTED_QUESTIONS } from '../lib/chat';
import { LINKEDIN_URL } from '../content/profiles';
import spriteImage from '../assets/sprite.png';
import './Home.css';

const Home = () => {
  usePageMeta(homeMeta());
  const { projects, status } = usePortfolio();
  const { openChat } = useSite();
  const [chosen, setChosen] = useState(null);

  const timeline = useMemo(() => [...projects].sort(byDate), [projects]);

  const index = Math.min(chosen ?? openingIndex(timeline), timeline.length - 1);
  const project = timeline[index];

  return (
    <>
      <World projects={timeline} index={Math.max(index, 0)} onChange={setChosen}>
        <h1>I’m Matthew, a data engineer who builds it all.</h1>
        <p>
          I’ve worked on data jobs that pull and transform hundreds of millions of records. On my own
          time I build the whole thing: the pipeline, the app and the AI on top. Pick a stop and I’ll
          run you there.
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

      <section className="wrap what-i-do">
        <h2>What I do</h2>
        <ul>
          <li>
            <h3>Move data at scale</h3>
            <p>
              In my career I’ve used Spark, MongoDB and SQL Server, on jobs that reach hundreds of
              millions of records. I’ve scheduled data jobs as DAGs with Argo Workflows.
            </p>
          </li>
          <li>
            <h3>Build it end to end</h3>
            <p>
              I’ve been building software professionally since 2019, before AI could write it for me. I know how
              the pipeline, database, API and interface work because I’ve built each of them myself.
            </p>
          </li>
          <li>
            <h3>Put AI to work</h3>
            <p>
              I build it into my products, like the assistant on this site that searches my projects
              to answer you. When I code, it speeds up my workflow and makes me more efficient at work I
              already know how to do.
            </p>
          </li>
        </ul>
        <div className="actions">
          <a className="btn btn-primary" href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer">
            Connect on LinkedIn
          </a>
          <span>Want to talk about data work? This is the best way to reach me.</span>
        </div>
      </section>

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
