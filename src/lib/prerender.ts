declare global {
  interface Window {
    __QORE_PRERENDER__?: boolean;
    __PRERENDER_STATUS?: {
      _DOCUMENT_EVENT_RESOLVED?: boolean;
    };
  }
}

export const PRERENDER_READY_EVENT = 'qore-prerender-ready';

export function isPrerenderEnvironment() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return false;
  }

  return Boolean(
    window.__QORE_PRERENDER__ ||
      window.__PRERENDER_STATUS ||
      navigator.userAgent.includes('HeadlessChrome')
  );
}

export function dispatchPrerenderReady() {
  if (typeof document === 'undefined') {
    return;
  }

  document.dispatchEvent(new Event(PRERENDER_READY_EVENT));
}
