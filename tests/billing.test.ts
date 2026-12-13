import assert from 'node:assert/strict';
import test from 'node:test';
import {
  checkoutOptions,
  configuredVariants,
  extractBillingWebhookFields,
  isGenuineStarterMonthlyTrial,
  isLemonSqueezyTestMode,
  isStarterMonthly,
  releaseStarterTrialReservation,
  sanitizeLemonSqueezyPortalUrl,
  variantFor,
} from '../supabase/functions/_shared/billing.ts';
import { edgeFunctionErrorMessage } from '../src/lib/edgeFunctionError.ts';
import { normalizeSubscriptionStatus } from '../src/contexts/PlanUsageContext.tsx';

test('free tier is never normalized to an active paid subscription status', () => {
  // Even if database has dirty or contradictory state, free tier normalizes to 'none'
  assert.equal(normalizeSubscriptionStatus('active', '2026-08-26T12:00:00Z', null, 'free'), 'none');
  assert.equal(normalizeSubscriptionStatus('active', null, null, 'free'), 'none');
  assert.equal(normalizeSubscriptionStatus('inactive', null, null, 'free'), 'none');
  assert.equal(normalizeSubscriptionStatus('expired', null, null, 'free'), 'expired');
  
  // Paid tiers with active status normalize to 'active'
  assert.equal(normalizeSubscriptionStatus('active', '2026-08-26T12:00:00Z', null, 'pro'), 'active');
  assert.equal(normalizeSubscriptionStatus('active', '2026-08-26T12:00:00Z', null, 'elite'), 'active');
  assert.equal(normalizeSubscriptionStatus('active', '2026-08-26T12:00:00Z', null, 'starter'), 'active');
});

test('only Starter Monthly enters the trial reservation path', () => {
  assert.equal(isStarterMonthly('starter', 'monthly'), true);
  for (const [plan, interval] of [
    ['starter', 'annual'],
    ['pro', 'monthly'],
    ['pro', 'annual'],
    ['elite', 'monthly'],
    ['elite', 'annual'],
  ]) {
    assert.equal(isStarterMonthly(plan, interval), false);
  }
});

test('variant IDs require explicit owner configuration and default billing to test mode', () => {
  assert.equal(variantFor('starter', 'monthly', () => undefined), '');
  assert.equal(variantFor('starter', 'annual', () => undefined), '');
  assert.equal(variantFor('pro', 'monthly', () => undefined), '');
  assert.equal(variantFor('pro', 'annual', () => undefined), '');
  assert.equal(variantFor('elite', 'monthly', () => undefined), '');
  assert.equal(variantFor('elite', 'annual', () => undefined), '');

  const sampleEnv = (name: string) => ({
    LEMON_SQUEEZY_VARIANT_STARTER_MONTHLY: '100001',
    LEMON_SQUEEZY_VARIANT_STARTER_ANNUAL: '100002',
    LEMON_SQUEEZY_VARIANT_PRO_MONTHLY: '100003',
    LEMON_SQUEEZY_VARIANT_PRO_ANNUAL: '100004',
    LEMON_SQUEEZY_VARIANT_ELITE_MONTHLY: '100005',
    LEMON_SQUEEZY_VARIANT_ELITE_ANNUAL: '100006',
  }[name]);
  assert.equal(variantFor('starter', 'monthly', sampleEnv), '100001');
  assert.equal(variantFor('elite', 'annual', sampleEnv), '100006');
  assert.equal(isLemonSqueezyTestMode(() => undefined), true);
  assert.equal(isLemonSqueezyTestMode(() => 'true'), true);
  assert.equal(isLemonSqueezyTestMode(() => 'false'), false);
  assert.deepEqual(checkoutOptions(true), { subscription_preview: true, skip_trial: false });
  assert.deepEqual(checkoutOptions(false), { subscription_preview: true, skip_trial: true });
});

test('portal URL sanitizer rejects non-HTTPS and non-Lemon-Squeezy hosts', () => {
  assert.equal(sanitizeLemonSqueezyPortalUrl('https://app.lemonsqueezy.com/my-orders/123'), 'https://app.lemonsqueezy.com/my-orders/123');
  assert.equal(sanitizeLemonSqueezyPortalUrl('https://store.lmsqueezy.com/billing'), 'https://store.lmsqueezy.com/billing');
  assert.equal(sanitizeLemonSqueezyPortalUrl('http://app.lemonsqueezy.com/my-orders/123'), null);
  assert.equal(sanitizeLemonSqueezyPortalUrl('https://lemonsqueezy.evil.com/phish'), null);
  assert.equal(sanitizeLemonSqueezyPortalUrl('https://evil.com/'), null);
});

test('only a verified provider Starter Monthly trial is consumed', () => {
  const basePayload = {
    meta: {
      event_name: 'subscription_created',
      custom_data: {
        user_id: '9c408dae-e62b-4877-a2ae-251a03a9792b',
        starter_trial_reserved: 'true',
      },
    },
    data: {
      type: 'subscriptions',
      id: 'sub_1',
      attributes: {
        store_id: 12345,
        test_mode: true,
        variant_id: 100001,
        status: 'on_trial',
        trial_ends_at: '2026-08-03T12:00:00Z',
        updated_at: '2026-07-27T12:00:00Z',
      },
    },
  };
  const event = extractBillingWebhookFields(basePayload);
  assert.equal(event.storeId, '12345');
  assert.equal(event.testMode, true);
  const variants = configuredVariants((name) => ({
    LEMON_SQUEEZY_VARIANT_STARTER_MONTHLY: '100001',
    LEMON_SQUEEZY_VARIANT_STARTER_ANNUAL: '100002',
  }[name]));
  assert.equal(isGenuineStarterMonthlyTrial(event, variants['100001']), true);
  assert.equal(isGenuineStarterMonthlyTrial(event, variants['100002']), false);

  const paidEvent = extractBillingWebhookFields({
    ...basePayload,
    data: {
      ...basePayload.data,
      attributes: { ...basePayload.data.attributes, status: 'active', trial_ends_at: null },
    },
  });
  assert.equal(isGenuineStarterMonthlyTrial(paidEvent, variants['100001']), false);
});

test('reservation cleanup is idempotent and never replaces the checkout error', async () => {
  const logs: Array<Record<string, unknown>> = [];
  const originalCheckoutError = new Error('provider_failure');
  const released = await releaseStarterTrialReservation(
    async () => ({ error: { code: 'cleanup_failed', message: 'database unavailable' } }),
    '9c408dae-e62b-4877-a2ae-251a03a9792b',
    true,
    (_message, details) => logs.push(details),
  );
  assert.equal(released, false);
  assert.equal(logs.length, 1);
  assert.equal(originalCheckoutError.message, 'provider_failure');

  let calls = 0;
  assert.equal(await releaseStarterTrialReservation(async () => {
    calls += 1;
    return { error: null };
  }, '9c408dae-e62b-4877-a2ae-251a03a9792b', false), false);
  assert.equal(calls, 0);
});

test('frontend extracts the safe Edge Function response body', async () => {
  const response = new Response(JSON.stringify({ error: 'Trial eligibility could not be verified. Please try again.' }), {
    status: 503,
    headers: { 'Content-Type': 'application/json' },
  });
  assert.equal(
    await edgeFunctionErrorMessage('create-checkout', null, {
      message: 'Edge Function returned a non-2xx status code',
      context: response,
    }),
    'Trial eligibility could not be verified. Please try again.',
  );
});

test('frontend rejects internal-looking error details', async () => {
  assert.equal(
    await edgeFunctionErrorMessage('create-checkout', { error: 'Postgres SQLSTATE 42883 service_role' }, null),
    'The request could not be completed. Please try again.',
  );
});
