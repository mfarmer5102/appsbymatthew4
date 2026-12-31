import { useCallback, useEffect, useMemo, useState } from 'react';
import { SiteContext } from './contexts';
import { ADMIN_CODE_KEY, adminAPI } from '../config/api';
import { readStorage, writeStorage } from '../lib/storage';

const SiteProvider = ({ children }) => {
  // index.html has already set the attribute, from the saved choice or the system's.
  const [theme, setTheme] = useState(
    () => (typeof document !== 'undefined' && document.documentElement.dataset.theme) || 'light',
  );
  // True only once the server has accepted the stored code, so nothing about admin mode
  // shows to someone who merely has a value saved under that key.
  const [isAdmin, setIsAdmin] = useState(false);
  const [wantsAdminMode, setWantsAdminMode] = useState(() => readStorage('adminMode') === 'true');
  const isAdminMode = isAdmin && wantsAdminMode;
  const [chat, setChat] = useState({ isOpen: false, question: null });

  useEffect(() => {
    if (!readStorage(ADMIN_CODE_KEY)) return;
    // A refused code and an unreachable server both leave the public site as it is.
    adminAPI.verify().then(setIsAdmin, () => {});
  }, []);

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
    writeStorage('adminMode', String(!wantsAdminMode));
    setWantsAdminMode(!wantsAdminMode);
  }, [wantsAdminMode]);

  const openChat = useCallback((question = null) => setChat({ isOpen: true, question }), []);
  const closeChat = useCallback(() => setChat({ isOpen: false, question: null }), []);
  const takeQuestion = useCallback(() => setChat((prev) => ({ ...prev, question: null })), []);

  const value = useMemo(
    () => ({
      theme, toggleTheme, isAdmin, isAdminMode, toggleAdminMode,
      chat, openChat, closeChat, takeQuestion,
    }),
    [theme, toggleTheme, isAdmin, isAdminMode, toggleAdminMode, chat, openChat, closeChat, takeQuestion],
  );

  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
};

export default SiteProvider;
