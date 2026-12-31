import { useCallback, useEffect, useMemo, useState } from 'react';
import { PortfolioContext, useSite } from './contexts';
import { applicationsAPI, skillsAPI, skillTypesAPI, supportStatusAPI } from '../config/api';

const EMPTY = { projects: [], skills: [], skillTypes: [], statuses: [] };

const load = async (isAdminMode) => {
  const [projects, skills, skillTypes, statuses] = await Promise.all([
    applicationsAPI.getAll({ limit: 200 }),
    // Hidden skills are left out of the public listing, so admin mode asks for them.
    skillsAPI.getAll({ limit: 200, ...(isAdminMode && { include_hidden: true }) }),
    // Only the admin forms need the lookup tables.
    isAdminMode ? skillTypesAPI.getAll() : [],
    isAdminMode ? supportStatusAPI.getAll() : [],
  ]);
  return { projects, skills, skillTypes, statuses };
};

const PortfolioProvider = ({ children }) => {
  const { isAdminMode } = useSite();
  const [data, setData] = useState(EMPTY);
  const [status, setStatus] = useState('loading');

  const refresh = useCallback(async () => {
    const next = await load(isAdminMode);
    setData(next);
    setStatus('ready');
  }, [isAdminMode]);

  useEffect(() => {
    let current = true;
    load(isAdminMode).then(
      (next) => {
        if (!current) return;
        setData(next);
        setStatus('ready');
      },
      (error) => {
        console.error('Could not load the portfolio:', error);
        if (current) setStatus('error');
      },
    );
    return () => { current = false; };
  }, [isAdminMode]);

  const retry = useCallback(() => {
    setStatus('loading');
    refresh().catch(() => setStatus('error'));
  }, [refresh]);

  const value = useMemo(() => ({ ...data, status, refresh, retry }), [data, status, refresh, retry]);

  return <PortfolioContext.Provider value={value}>{children}</PortfolioContext.Provider>;
};

export default PortfolioProvider;
