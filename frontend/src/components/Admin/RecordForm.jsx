import { useState } from 'react';
import Modal from './Modal';
import { errorMessage } from '../../config/api';

/**
 * The frame every admin form shares: save, cancel, and delete with a confirmation step.
 * A failed request keeps the form open with the reason next to the buttons.
 */
const RecordForm = ({ noun, name, form, toPayload, onSave, onDelete, onClose, children }) => {
  const [isConfirming, setIsConfirming] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState('');
  const isEditing = Boolean(name);

  const attempt = async (action, fallback) => {
    setIsBusy(true);
    setError('');
    try {
      await action();
    } catch (err) {
      console.error(fallback, err);
      setError(errorMessage(err, fallback));
      setIsBusy(false);
    }
  };

  const submit = form.handleSubmit((values) =>
    attempt(() => onSave(toPayload(values)), `The ${noun} could not be saved.`),
  );
  const remove = () => attempt(onDelete, `The ${noun} could not be deleted.`);

  return (
    <Modal title={isEditing ? `Edit ${name}` : `Add ${noun}`} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <div className="modal-fields">{children}</div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="modal-actions">
          {isConfirming ? (
            <>
              <p>Delete {name}? It will disappear from the site.</p>
              <button type="button" className="btn" onClick={() => setIsConfirming(false)}>Keep it</button>
              <button type="button" className="btn btn-primary" onClick={remove} disabled={isBusy}>Delete</button>
            </>
          ) : (
            <>
              {isEditing && (
                <button type="button" className="text-button danger" onClick={() => setIsConfirming(true)}>
                  Delete
                </button>
              )}
              <button type="button" className="btn" onClick={onClose}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={isBusy}>
                {isBusy ? 'Saving…' : 'Save'}
              </button>
            </>
          )}
        </div>
      </form>
    </Modal>
  );
};

export default RecordForm;
