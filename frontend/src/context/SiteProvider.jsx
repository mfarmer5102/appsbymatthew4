import { useCallback, useEffect, useMemo, useState } from 'react';
import { SiteContext } from './contexts';
import { ADMIN_CODE_KEY } from '../config/api';
import { readStorage, writeStorage } from '../lib/storage';

const SiteProvider = ({ children }) => {
  // index.html has already set the attribute, from the saved choice or the system's.
  const [theme, setTheme] = useState(
    () => (typeof document !== 'undefined' && document.documentElement.dataset.theme) || 'light',
  );
  const [hasAdminCode] = useState(() => Boolean(readStorage(ADMIN_CODE_KEY)));
  const [isAdminMode, setIsAdminMode] = useState(
    () => hasAdminCode && readStorage('adminMode') === 'true',
  );
  const [chat, setChat] = useState({ isOpen: false, question: null });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'dark' ? '#0d1230' : '#4aa8ee');
  }, [theme]);

  const toggleTheme = useCallback(() => {
    const next = theme === 'dark' ? 'light' : 'dark';
    // Saved only on a deliberate choice, so everyone else keeps following their system.
    writeStorage('theme', next);
    setTheme(next);
  }, [theme]);

  const toggleAdminMode = useCallback(() => {
    writeStorage('adminMode', String(!isAdminMode));
    setIsAdminMode(!isAdminMode);
  }, [isAdminMode]);

  const openChat = useCallback((question = null) => setChat({ isOpen: true, question }), []);
  const closeChat = useCallback(() => setChat({ isOpen: false, question: null }), []);
  const takeQuestion = useCallback(() => setChat((prev) => ({ ...prev, question: null })), []);

  const value = useMemo(
    () => ({
      theme, toggleTheme, hasAdminCode, isAdminMode, toggleAdminMode,
      chat, openChat, closeChat, takeQuestion,
    }),
    [theme, toggleTheme, hasAdminCode, isAdminMode, toggleAdminMode, chat, openChat, closeChat, takeQuestion],
  );

  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
};

export default SiteProvider;
