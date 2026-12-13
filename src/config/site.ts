/**
 * Central self-hosting site configuration.
 * All values are derived from explicit browser-safe environment variables
 * with neutral local defaults so Qore-OSS never points to Qore production.
 */

const rawAppUrl = (import.meta.env.VITE_APP_URL || '').trim().replace(/\/+$/, '');
const rawSupportEmail = (import.meta.env.VITE_SUPPORT_EMAIL || '').trim();

export const SITE_URL: string = (() => {
  if (rawAppUrl) {
    try {
      const parsed = new URL(rawAppUrl);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.origin;
      }
    } catch {
      // fall through
    }
  }
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return 'http://localhost:3000';
})();

export const SUPPORT_EMAIL: string = rawSupportEmail || 'support@example.com';

export function siteUrl(path = '/'): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return normalizedPath === '/' ? SITE_URL : `${SITE_URL}${normalizedPath}`;
}
