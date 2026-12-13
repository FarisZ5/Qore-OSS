export const APPSUMO_TOKEN_URL = 'https://appsumo.com/openid/token/';
export const APPSUMO_OAUTH_LICENSE_URL = 'https://appsumo.com/openid/license_key/';
export const APPSUMO_API_BASE_URL = 'https://api.licensing.appsumo.com/v2';

export type AppSumoEventType = 'purchase' | 'activate' | 'upgrade' | 'downgrade' | 'deactivate';

export type AppSumoWebhook = {
  licenseKey: string;
  previousLicenseKey: string | null;
  event: AppSumoEventType;
  licenseStatus: string;
  eventTimestampMs: number;
  licenseCreatedAtMs: number;
  tier: 1 | 2 | 3;
  test: boolean;
  reason: string | null;
};

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const eventTypes = new Set<AppSumoEventType>(['purchase', 'activate', 'upgrade', 'downgrade', 'deactivate']);

export function appSumoTierName(tier: number) {
  return tier === 1 ? 'starter' : tier === 2 ? 'pro' : tier === 3 ? 'elite' : null;
}

export function parseAppSumoWebhook(value: unknown): AppSumoWebhook | null {
  if (!value || typeof value !== 'object') return null;
  const body = value as Record<string, unknown>;
  const licenseKey = String(body.license_key ?? '');
  const previousLicenseKey = body.prev_license_key == null ? null : String(body.prev_license_key);
  const event = String(body.event ?? '') as AppSumoEventType;
  const tier = Number(body.tier);
  const eventTimestampMs = Number(body.event_timestamp);
  const licenseCreatedAtMs = Number(body.created_at);
  if (!uuidPattern.test(licenseKey)
    || (previousLicenseKey !== null && !uuidPattern.test(previousLicenseKey))
    || !eventTypes.has(event)
    || !Number.isSafeInteger(eventTimestampMs) || eventTimestampMs <= 0
    || !Number.isSafeInteger(licenseCreatedAtMs) || licenseCreatedAtMs <= 0
    || !appSumoTierName(tier)) return null;
  if ((event === 'upgrade' || event === 'downgrade') && !previousLicenseKey) return null;
  const extra = body.extra && typeof body.extra === 'object' ? body.extra as Record<string, unknown> : null;
  return {
    licenseKey,
    previousLicenseKey,
    event,
    licenseStatus: String(body.license_status ?? ''),
    eventTimestampMs,
    licenseCreatedAtMs,
    tier: tier as 1 | 2 | 3,
    test: body.test === true,
    reason: typeof extra?.reason === 'string' ? extra.reason.slice(0, 500) : null,
  };
}

function toHex(bytes: Uint8Array) {
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}

export async function sha256Hex(value: string) {
  return toHex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))));
}

export async function appSumoWebhookSignature(apiKey: string, timestamp: string, rawBody: string) {
  const key = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(apiKey), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'],
  );
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${timestamp}${rawBody}`));
  return toHex(new Uint8Array(signature));
}

export async function verifyAppSumoWebhookSignature(
  apiKey: string,
  timestamp: string | null,
  rawBody: string,
  receivedSignature: string | null,
) {
  if (!apiKey || !timestamp || !receivedSignature || !/^[0-9a-f]{64}$/i.test(receivedSignature)) return false;
  const expected = await appSumoWebhookSignature(apiKey, timestamp, rawBody);
  let mismatch = expected.length ^ receivedSignature.length;
  for (let index = 0; index < Math.max(expected.length, receivedSignature.length); index += 1) {
    mismatch |= (expected.charCodeAt(index) || 0) ^ (receivedSignature.toLowerCase().charCodeAt(index) || 0);
  }
  return mismatch === 0;
}

const DEFAULT_WEBHOOK_MAX_SKEW_MS = 15 * 60 * 1000;

export function isFreshWebhookTimestamp(
  timestamp: string | null,
  nowMs: number = Date.now(),
  maxSkewMs: number = DEFAULT_WEBHOOK_MAX_SKEW_MS,
): boolean {
  if (!timestamp || !/^\d{10,16}$/.test(timestamp)) return false;
  const parsed = Number(timestamp);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) return false;
  const timestampMs = timestamp.length <= 10 ? parsed * 1000 : parsed;
  return Math.abs(nowMs - timestampMs) <= maxSkewMs;
}
