import { createContext, useContext, useEffect } from 'react';
import { applyHead } from '../lib/seo';

export const SiteContext = createContext(null);
export const PortfolioContext = createContext(null);

/** Theme, admin mode and the chat panel. */
export const useSite = () => useContext(SiteContext);

/** Projects and skills, loaded once and shared by every page. */
export const usePortfolio = () => useContext(PortfolioContext);

/** Set the page's title and search tags, from src/lib/seo.js. Pass null to leave them alone. */
export const usePageMeta = (meta) => {
  const key = JSON.stringify(meta);
  useEffect(() => {
    const next = JSON.parse(key);
    if (next) applyHead(next);
  }, [key]);
};
