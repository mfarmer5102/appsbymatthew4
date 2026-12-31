// Draws a page to HTML at deploy time. Only scripts/prerender.js loads this.
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import App from './App.jsx';

export * from './lib/seo.js';

export const renderPage = (path, saved) =>
  renderToString(
    <StaticRouter location={path}>
      <App saved={saved} />
    </StaticRouter>,
  );
