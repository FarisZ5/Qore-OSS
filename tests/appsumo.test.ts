import assert from 'node:assert/strict';
import test from 'node:test';
import {
  APPSUMO_API_BASE_URL,
  APPSUMO_OAUTH_LICENSE_URL,
  APPSUMO_TOKEN_URL,
  appSumoTierName,
  appSumoWebhookSignature,
  isFreshWebhookTimestamp,
  parseAppSumoWebhook,
  sha256Hex,
  verifyAppSumoWebhookSignature,
} from '../supabase/functions/_shared/appsumo.ts';
import { PLAN_BY_ID } from '../src/config/billing.ts';

const basePayload = {
  license_key: '3794577c-3dbc-11ec-9bbc-0242ac130002',
  event: 'activate',
  license_status: 'inactive',
  event_timestamp: 1_671_586_699_927,
  created_at: 1_671_586_699_922,
  tier: 1,
  test: false,
  extra: { reason: 'Purchased by the customer' },
};

test('AppSumo tier integers map only to QORE lifetime tiers', () => {
  assert.equal(appSumoTierName(1), 'starter');
  assert.equal(appSumoTierName(2), 'pro');
  assert.equal(appSumoTierName(3), 'elite');
  assert.equal(appSumoTierName(0), null);
  assert.equal(appSumoTierName(4), null);
});

test('lifetime tiers retain the specified monthly AI and active-client limits', () => {
  assert.deepEqual(
    ['starter', 'pro', 'elite'].map((id) => {
      const plan = PLAN_BY_ID[id as keyof typeof PLAN_BY_ID];
      return [id, plan.clientLimit, plan.aiGenerationLimit];
    }),
    [
      ['starter', 20, 20],
      ['pro', 50, 75],
      ['elite', 100, 200],
    ],
  );
});

test('valid lifecycle payloads are parsed without trusting plan names or prices', () => {
  for (const [event, tier] of [['purchase', 1], ['activate', 1], ['deactivate', 3]] as const) {
    const parsed = parseAppSumoWebhook({ ...basePayload, event, tier });
    assert.equal(parsed?.event, event);
    assert.equal(parsed?.tier, tier);
  }
  const changed = parseAppSumoWebhook({
    ...basePayload,
    event: 'upgrade',
    tier: 2,
    prev_license_key: basePayload.license_key,
    license_key: 'c86ad3d7-3942-4d11-8814-b0bd81971691',
  });
  assert.equal(changed?.previousLicenseKey, basePayload.license_key);
  assert.equal(changed?.tier, 2);
});

test('invalid tiers, keys, timestamps, and tier changes without a previous key are rejected', () => {
  assert.equal(parseAppSumoWebhook({ ...basePayload, tier: 4 }), null);
  assert.equal(parseAppSumoWebhook({ ...basePayload, license_key: 'not-a-key' }), null);
  assert.equal(parseAppSumoWebhook({ ...basePayload, event_timestamp: 0 }), null);
  assert.equal(parseAppSumoWebhook({ ...basePayload, event: 'upgrade', tier: 2 }), null);
  assert.equal(parseAppSumoWebhook({ ...basePayload, event: 'unknown' }), null);
});

test('webhook signatures bind the exact timestamp and raw request body', async () => {
  const key = 'test-api-key';
  const timestamp = '1671586699927';
  const rawBody = JSON.stringify(basePayload);
  const signature = await appSumoWebhookSignature(key, timestamp, rawBody);
  assert.match(signature, /^[0-9a-f]{64}$/);
  assert.equal(await verifyAppSumoWebhookSignature(key, timestamp, rawBody, signature), true);
  assert.equal(await verifyAppSumoWebhookSignature(key, `${timestamp}0`, rawBody, signature), false);
  assert.equal(await verifyAppSumoWebhookSignature(key, timestamp, `${rawBody} `, signature), false);
  assert.equal(await verifyAppSumoWebhookSignature(key, timestamp, rawBody, null), false);
});

test('claims and webhook identifiers use deterministic SHA-256 hashes', async () => {
  assert.equal(await sha256Hex('QORE'), '0368a5565e5ba137cd4c5ec308c321b6a9f37700219f384ccab6de89b0509653');
});

test('OAuth and Licensing endpoints remain pinned to the documented HTTPS origins', () => {
  assert.equal(APPSUMO_TOKEN_URL, 'https://appsumo.com/openid/token/');
  assert.equal(APPSUMO_OAUTH_LICENSE_URL, 'https://appsumo.com/openid/license_key/');
  assert.equal(APPSUMO_API_BASE_URL, 'https://api.licensing.appsumo.com/v2');
});

test('webhook timestamp freshness rejects stale or malformed timestamps', () => {
  const nowMs = 1_700_000_000_000;
  assert.equal(isFreshWebhookTimestamp(String(nowMs), nowMs), true);
  assert.equal(isFreshWebhookTimestamp(String(Math.floor(nowMs / 1000)), nowMs), true);
  assert.equal(isFreshWebhookTimestamp(String(nowMs - 20 * 60 * 1000), nowMs), false);
  assert.equal(isFreshWebhookTimestamp(String(nowMs + 20 * 60 * 1000), nowMs), false);
  assert.equal(isFreshWebhookTimestamp('invalid', nowMs), false);
  assert.equal(isFreshWebhookTimestamp(null, nowMs), false);
});
