import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import ErrorBoundary from './ErrorBoundary.jsx';
import { initAnalytics } from './analytics.js';
import './index.css';

const rootEl = document.getElementById('root');
const tree = (
  <StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>
);

if (rootEl.hasChildNodes() && !rootEl.innerHTML.includes('<!--ssr-empty-->')) {
  hydrateRoot(rootEl, tree);
} else {
  createRoot(rootEl).render(tree);
}

initAnalytics();
