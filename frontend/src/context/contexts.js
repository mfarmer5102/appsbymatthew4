import { createContext, useContext, useEffect } from 'react';

export const SiteContext = createContext(null);
export const PortfolioContext = createContext(null);

/** Theme, admin mode and the chat panel. */
export const useSite = () => useContext(SiteContext);

/** Projects and skills, loaded once and shared by every page. */
export const usePortfolio = () => useContext(PortfolioContext);

export const usePageTitle = (title) => {
  useEffect(() => {
    document.title = title ? `${title} | Apps by Matthew` : 'Matthew, data engineer | Apps by Matthew';
  }, [title]);
};
