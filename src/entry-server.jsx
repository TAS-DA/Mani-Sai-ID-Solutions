import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import App from './App.jsx';
import ErrorBoundary from './ErrorBoundary.jsx';

export function render(url = '/') {
  return renderToString(
    <StrictMode>
      <ErrorBoundary>
        <StaticRouter location={url}>
          <App />
        </StaticRouter>
      </ErrorBoundary>
    </StrictMode>
  );
}
