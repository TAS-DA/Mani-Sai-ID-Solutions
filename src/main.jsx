import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import App from './App.jsx';
import ErrorBoundary from './ErrorBoundary.jsx';
import { initAnalytics } from './analytics.js';
import './index.css';

const rootEl = document.getElementById('root');
const tree = (
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>
);

if (rootEl.hasChildNodes() && !rootEl.innerHTML.includes('<!--ssr-empty-->')) {
  hydrateRoot(rootEl, tree);
} else {
  createRoot(rootEl).render(tree);
}

initAnalytics();
