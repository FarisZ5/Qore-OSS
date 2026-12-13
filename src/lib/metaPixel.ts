/**
 * Opt-in Meta Pixel (fbq) wrapper with explicit user consent and event-ID deduplication.
 *
 * Disabled by default in Qore-OSS. Loads fbevents.js dynamically ONLY when:
 *   1. The installation owner sets VITE_ENABLE_META_PIXEL="true" and a numeric VITE_META_PIXEL_ID.
 *   2. The visitor has explicitly granted tracking consent.
 */

import { generateUUID } from '../utils/uuid';
import { hasTrackingConsent, isMetaTrackingConfigured } from './trackingConsent';

type MetaStandardEvent =
  | 'PageView'
  | 'Lead'
  | 'ViewContent'
  | 'InitiateCheckout'
  | 'Subscribe'
  | 'StartTrial'
  | 'CompleteRegistration';

type FbqParams = Record<string, string | number | boolean | undefined>;

interface Fbq {
  (method: 'init', pixelId: string): void;
  (method: 'consent', action: 'grant' | 'revoke'): void;
  (method: 'track', event: MetaStandardEvent, params?: FbqParams, options?: { eventID: string }): void;
  (method: 'trackCustom', event: string, params?: FbqParams, options?: { eventID: string }): void;
  callMethod?: (...args: unknown[]) => void;
  queue?: unknown[];
  loaded?: boolean;
  version?: string;
  push?: (...args: unknown[]) => void;
}

declare global {
  interface Window {
    fbq?: Fbq;
    _fbq?: Fbq;
  }
}

const PIXEL_ID = (import.meta.env.VITE_META_PIXEL_ID || '').trim();
let scriptLoaded = false;
let initializedPixelId: string | null = null;

function generateEventId(): string {
  return generateUUID();
}

function ensurePixelScriptLoaded(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (!isMetaTrackingConfigured() || !hasTrackingConsent()) return false;

  if (!window.fbq) {
    const queue: unknown[] = [];
    const fbqStub = ((...args: unknown[]) => {
      if (fbqStub.callMethod) {
        fbqStub.callMethod(...args);
      } else {
        queue.push(args);
      }
    }) as Fbq;
    fbqStub.queue = queue;
    fbqStub.push = (...args: unknown[]) => queue.push(args);
    fbqStub.loaded = true;
    fbqStub.version = '2.0';
    window.fbq = fbqStub;
    window._fbq = fbqStub;
  }

  if (!scriptLoaded) {
    scriptLoaded = true;
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://connect.facebook.net/en_US/fbevents.js';
    document.head.appendChild(script);
  }

  if (initializedPixelId !== PIXEL_ID) {
    window.fbq('consent', 'grant');
    window.fbq('init', PIXEL_ID);
    initializedPixelId = PIXEL_ID;
  }
  return true;
}

export function initMetaPixel(): void {
  if (!ensurePixelScriptLoaded() || !window.fbq) return;
  window.fbq('track', 'PageView');
}

export function trackMetaEvent(
  event: MetaStandardEvent,
  params?: FbqParams,
): string | null {
  if (!ensurePixelScriptLoaded() || !window.fbq) return null;
  const eventID = generateEventId();
  window.fbq('track', event, params ?? {}, { eventID });
  return eventID;
}
