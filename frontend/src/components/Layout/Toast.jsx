import { useEffect, useState } from 'react';
import { FaXmark } from 'react-icons/fa6';

/** A short notice that leaves by itself. Its CSS animation is the timer, so hovering pauses it. */
const Toast = ({ children }) => {
  const [isShown, setIsShown] = useState(false);

  // Screen readers only announce text added to a live region that is already on the page.
  useEffect(() => setIsShown(true), []);

  return (
    <div className="toast-region" role="status">
      {isShown && (
        <div className="toast" onAnimationEnd={() => setIsShown(false)}>
          <p>{children}</p>
          <button type="button" className="icon-button" aria-label="Dismiss" onClick={() => setIsShown(false)}><FaXmark /></button>
        </div>
      )}
    </div>
  );
};

export default Toast;
