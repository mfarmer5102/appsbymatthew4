import { useCallback, useEffect, useMemo, useState } from 'react';
import { PortfolioContext } from './contexts';
import { applicationsAPI, skillsAPI } from '../config/api';

const EMPTY = { projects: [], skills: [] };

const load = async () => {
  const [projects, skills] = await Promise.all([
    applicationsAPI.getAll({ limit: 200 }),
    skillsAPI.getAll({ limit: 200 }),
  ]);
  return { projects, skills };
};

const PortfolioProvider = ({ saved, children }) => {
  const [data, setData] = useState({ ...EMPTY, ...saved });
  const [loadStatus, setStatus] = useState('loading');
  // Saved data is shown at once and then replaced.
  const status = saved ? 'ready' : loadStatus;

  const refresh = useCallback(async () => {
    try {
      setData(await load());
      setStatus('ready');
    } catch (error) {
      console.error('Could not load the portfolio:', error);
      setStatus('error');
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const retry = useCallback(() => {
    setStatus('loading');
    refresh();
  }, [refresh]);

  const value = useMemo(() => ({ ...data, status, loadStatus, retry }), [data, status, loadStatus, retry]);

  return <PortfolioContext.Provider value={value}>{children}</PortfolioContext.Provider>;
};

export default PortfolioProvider;
