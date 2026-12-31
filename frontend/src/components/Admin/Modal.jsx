import { useEffect, useId, useRef } from 'react';
import { FaXmark } from 'react-icons/fa6';
import './Modal.css';

/** A native dialog, which brings focus trapping, Escape and an inert page with it. */
const Modal = ({ title, onClose, children }) => {
  const ref = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className="modal"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <header>
        <h2 id={titleId}>{title}</h2>
        <button type="button" className="icon-button" onClick={onClose} aria-label="Close">
          <FaXmark aria-hidden="true" />
        </button>
      </header>
      {children}
    </dialog>
  );
};

export default Modal;
