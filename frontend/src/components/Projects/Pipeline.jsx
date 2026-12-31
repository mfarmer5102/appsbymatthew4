import './Pipeline.css';

/** The path data takes through a project, one box per step. */
const Pipeline = ({ steps, note }) => (
  <section>
    <h2>How the data moves</h2>
    <ol className="pipeline">
      {steps.map(({ tool, does }) => (
        <li key={does}>
          <strong>{tool}</strong>
          <span>{does}</span>
        </li>
      ))}
    </ol>
    {note && <p className="pipeline-note">{note}</p>}
  </section>
);

export default Pipeline;
