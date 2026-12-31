import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaArrowRight } from 'react-icons/fa6';
import ProjectImage from '../Projects/ProjectImage';
import { yearOf } from '../../lib/projects';
import './World.css';

const SWIPE_PX = 40;

/**
 * A side-scrolling timeline. Each project is a billboard, oldest on the left, and the
 * runner stays in the middle of the screen while the world moves under him. All of the
 * positions are CSS, driven by --at (the current billboard) and --count.
 */
const World = ({ projects, index, onChange, children }) => {
  const navigate = useNavigate();
  const [run, setRun] = useState(null);
  const swipeStart = useRef(null);
  const last = projects.length - 1;

  const goTo = (next) => {
    const target = Math.max(0, Math.min(last, next));
    if (target === index) return;
    const duration = Math.min(700 + Math.abs(target - index) * 200, 1900);
    setRun({ direction: target > index ? 'right' : 'left', duration });
    onChange(target);
  };

  useEffect(() => {
    if (!run) return undefined;
    const timer = setTimeout(() => setRun((prev) => (prev === run ? { ...run, done: true } : prev)), run.duration);
    return () => clearTimeout(timer);
  }, [run]);

  const isRunning = Boolean(run && !run.done);

  const handleKeyDown = (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    goTo(index + (event.key === 'ArrowRight' ? 1 : -1));
  };

  const handlePointerUp = (event) => {
    if (swipeStart.current === null) return;
    const moved = event.clientX - swipeStart.current;
    swipeStart.current = null;
    if (Math.abs(moved) > SWIPE_PX) goTo(index + (moved < 0 ? 1 : -1));
  };

  const handleBoardClick = (event, i) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    if (i === index) navigate(`/applications/${projects[i].application_key}`);
    else goTo(i);
  };

  return (
    <section
      className="world"
      aria-label="Project timeline"
      style={{ '--at': index, '--count': projects.length, '--run': `${run?.duration ?? 0}ms` }}
      onKeyDown={handleKeyDown}
    >
      <div className="world-stars" aria-hidden="true" />
      <div className="world-orb" aria-hidden="true" />
      <div className="world-layer world-clouds" aria-hidden="true" />
      <div className="world-layer world-far" aria-hidden="true" />
      <div className="world-layer world-near" aria-hidden="true" />
      <div className="world-layer world-ground" aria-hidden="true" />

      <div className="wrap world-intro">{children}</div>

      <div
        className="world-stage"
        onPointerDown={(event) => { swipeStart.current = event.clientX; }}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => { swipeStart.current = null; }}
      >
        <div className="world-track">
          {projects.map((project, i) => (
            <a
              key={project.application_key}
              className="billboard"
              href={`/applications/${project.application_key}`}
              style={{ '--i': i }}
              tabIndex={i === index ? 0 : -1}
              aria-hidden={i === index ? undefined : true}
              onClick={(event) => handleBoardClick(event, i)}
              draggable="false"
            >
              <span className="billboard-screen"><ProjectImage project={project} eager={i >= last - 2} /></span>
              <span className="billboard-name">{project.title}</span>
            </a>
          ))}
        </div>
        <div
          className="runner"
          data-running={isRunning || undefined}
          data-direction={run?.direction}
          aria-hidden="true"
        />
      </div>

      {projects.length > 0 && (
        <div className="world-controls">
          <button type="button" className="btn" onClick={() => goTo(index - 1)} disabled={index === 0} aria-label="Earlier project">
            <FaArrowLeft aria-hidden="true" />
          </button>
          <ol>
            {projects.map((project, i) => {
              const year = yearOf(project);
              const isFirstOfYear = i === 0 || yearOf(projects[i - 1]) !== year;
              return (
                <li key={project.application_key}>
                  <button
                    type="button"
                    onClick={() => goTo(i)}
                    aria-label={`${project.title}, ${year}`}
                    aria-current={i === index ? 'step' : undefined}
                  >
                    <i />
                    {isFirstOfYear && <span><b>{year.slice(0, 2)}</b>{year.slice(2)}</span>}
                  </button>
                </li>
              );
            })}
          </ol>
          <button type="button" className="btn" onClick={() => goTo(index + 1)} disabled={index === last} aria-label="Later project">
            <FaArrowRight aria-hidden="true" />
          </button>
        </div>
      )}
    </section>
  );
};

export default World;
