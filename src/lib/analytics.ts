export type AnalyticsEvent =
  | 'homepage_viewed' | 'primary_cta_clicked' | 'signup_started' | 'signup_completed'
  | 'first_client_created' | 'first_program_created' | 'ai_generation_started'
  | 'ai_generation_succeeded' | 'ai_generation_failed' | 'ai_generation_recovered' | 'program_edited'
  | 'pdf_export_started' | 'pdf_export_completed' | 'pricing_viewed'
  | 'checkout_started' | 'subscription_completed' | 'trial_started'
  | 'trial_converted' | 'cancellation_requested' | 'subscription_cancelled';

type SafeProperties = Record<string, string | number | boolean | null | undefined>;

declare global { interface Window { dataLayer?: Array<Record<string, unknown>>; } }

const blockedKey = /(name|email|client|health|injur|allerg|workout|exercise|message|phone)/i;

// ── Meta Pixel bridge ───────────────────────────────────────────────────────
import { trackMetaEvent } from './metaPixel';

type MetaStandardEvent = 'PageView' | 'Lead' | 'ViewContent' | 'InitiateCheckout' | 'Subscribe' | 'StartTrial' | 'CompleteRegistration';

const META_EVENT_MAP: Partial<Record<AnalyticsEvent, MetaStandardEvent>> = {
  homepage_viewed: 'PageView',
  signup_completed: 'Lead',
  pricing_viewed: 'ViewContent',
  checkout_started: 'InitiateCheckout',
  subscription_completed: 'Subscribe',
  trial_started: 'StartTrial',
};

// ── Attribution ─────────────────────────────────────────────────────────────

export function captureAttribution() {
  const params = new URLSearchParams(window.location.search);
  const attribution = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term']
    .reduce<Record<string, string>>((result, key) => { const value = params.get(key); if (value) result[key] = value.slice(0, 120); return result; }, {});
  if (Object.keys(attribution).length) sessionStorage.setItem('qore_attribution', JSON.stringify(attribution));
}

export function trackEvent(event: AnalyticsEvent, properties: SafeProperties = {}) {
  const safeProperties = Object.fromEntries(Object.entries(properties).filter(([key, value]) => !blockedKey.test(key) && ['string', 'number', 'boolean'].includes(typeof value)));
  let attribution: Record<string, string> = {};
  try { attribution = JSON.parse(sessionStorage.getItem('qore_attribution') || '{}'); } catch { attribution = {}; }
  const detail = { event, ...attribution, ...safeProperties };
  window.dispatchEvent(new CustomEvent('qore:analytics', { detail }));
  if (Array.isArray(window.dataLayer)) window.dataLayer.push(detail);

  // Fire corresponding Meta Pixel event (if mapped)
  const metaEvent = META_EVENT_MAP[event];
  if (metaEvent) {
    trackMetaEvent(metaEvent, safeProperties as Record<string, string | number | boolean | undefined>);
  }
}

