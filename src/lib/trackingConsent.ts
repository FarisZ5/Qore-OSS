/**
 * Explicit user consent state for optional analytics/Meta tracking.
 *
 * Tracking is disabled by default in Qore-OSS. Even if an installation owner
 * configures VITE_ENABLE_META_PIXEL=true and VITE_META_PIXEL_ID, no third-party
 * tracking script is loaded or event sent unless the user explicitly grants consent.
 */

export type TrackingConsentState = 'unset' | 'granted' | 'denied';

const CONSENT_STORAGE_KEY = 'qore_tracking_consent';
const CONSENT_EVENT_NAME = 'qore:tracking-consent-changed';

export function isMetaTrackingConfigured(): boolean {
  const enabled = import.meta.env.VITE_ENABLE_META_PIXEL === 'true';
  const pixelId = (import.meta.env.VITE_META_PIXEL_ID || '').trim();
  return enabled && /^\d{5,30}$/.test(pixelId);
}

export function getTrackingConsent(): TrackingConsentState {
  if (typeof window === 'undefined') return 'unset';
  try {
    const value = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (value === 'granted' || value === 'denied') return value;
  } catch {
    // Ignore storage access errors in restricted browsers.
  }
  return 'unset';
}

export function hasTrackingConsent(): boolean {
  return isMetaTrackingConfigured() && getTrackingConsent() === 'granted';
}

export function setTrackingConsent(state: 'granted' | 'denied'): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, state);
  } catch {
    // Ignore storage access errors.
  }
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT_NAME, { detail: state }));
}

export function onTrackingConsentChange(handler: (state: TrackingConsentState) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const listener = () => handler(getTrackingConsent());
  window.addEventListener(CONSENT_EVENT_NAME, listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener(CONSENT_EVENT_NAME, listener);
    window.removeEventListener('storage', listener);
  };
}
