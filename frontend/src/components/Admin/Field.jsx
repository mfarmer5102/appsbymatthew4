import { useId } from 'react';

/** A labelled control. `children` receives the props that tie it to its label and error. */
export const Field = ({ label, hint, error, children }) => {
  const id = useId();
  const noteId = `${id}-note`;
  const note = error || hint;

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children({ id, 'aria-invalid': error ? true : undefined, 'aria-describedby': note ? noteId : undefined })}
      {note && <small id={noteId} className={error ? 'form-error' : undefined}>{note}</small>}
    </div>
  );
};

export const Checkbox = ({ label, hint, ...props }) => (
  <label className="checkbox">
    <input type="checkbox" {...props} />
    <span>{label}{hint && <small>{hint}</small>}</span>
  </label>
);
