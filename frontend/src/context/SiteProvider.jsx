import { useCallback, useEffect, useMemo, useState } from 'react';
import { SiteContext } from './contexts';
import { writeStorage } from '../lib/storage';

const SiteProvider = ({ children }) => {
  // index.html has already set the attribute, from the saved choice or the system's.
  const [theme, setTheme] = useState(
    () => (typeof document !== 'undefined' && document.documentElement.dataset.theme) || 'light',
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

  const openChat = useCallback((question = null) => setChat({ isOpen: true, question }), []);
  const closeChat = useCallback(() => setChat({ isOpen: false, question: null }), []);
  const takeQuestion = useCallback(() => setChat((prev) => ({ ...prev, question: null })), []);

  const value = useMemo(
    () => ({ theme, toggleTheme, chat, openChat, closeChat, takeQuestion }),
    [theme, toggleTheme, chat, openChat, closeChat, takeQuestion],
  );

  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
};

export default SiteProvider;
