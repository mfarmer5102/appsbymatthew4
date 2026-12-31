import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { applicationsAPI, errorMessage } from '../../config/api';

const AdminBar = () => {
  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState('');

  const rebuild = async () => {
    setIsRunning(true);
    setResult('');
    try {
      const { total, processed, failed } = await applicationsAPI.vectorize();
      setResult(`${processed} of ${total} indexed${failed ? `, ${failed} failed` : ''}`);
    } catch (error) {
      setResult(errorMessage(error, 'The index could not be rebuilt. Try again.'));
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="admin-bar">
      <nav aria-label="Admin">
        <NavLink to="/skill-types">Skill types</NavLink>
        <NavLink to="/support-status">Support statuses</NavLink>
      </nav>
      <button type="button" className="text-button" onClick={rebuild} disabled={isRunning}>
        {isRunning ? 'Rebuilding chat index…' : 'Rebuild chat index'}
      </button>
      <span role="status">{result}</span>
    </div>
  );
};

export default AdminBar;
