import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import App from './App.tsx';
import './index.css';
import { dispatchPrerenderReady } from './lib/prerender';

const queryClient = new QueryClient();

const app = (
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>
);

const root = document.getElementById('root')!;

const PRERENDERED_PATHS = new Set([
  '/',
  '/about',
  '/contact',
  '/blog',
  '/privacy',
  '/terms',
  '/cookies',
  '/security',
]);

const currentPath = typeof window !== 'undefined'
  ? window.location.pathname.replace(/\/$/, '') || '/'
  : '/';

const isPrerenderedRoute = PRERENDERED_PATHS.has(currentPath);

if (root.hasChildNodes() && isPrerenderedRoute) {
  try {
    hydrateRoot(root, app, {
      onRecoverableError(error) {
        console.warn('Hydration mismatch handled gracefully:', error);
      },
    });
  } catch {
    root.innerHTML = '';
    createRoot(root).render(app);
  }
} else {
  root.innerHTML = '';
  createRoot(root).render(app);
}

// Dispatch event for Puppeteer static prerendering
dispatchPrerenderReady();
setTimeout(dispatchPrerenderReady, 100);
setTimeout(dispatchPrerenderReady, 500);
setTimeout(dispatchPrerenderReady, 1500);
