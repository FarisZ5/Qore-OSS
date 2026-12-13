import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import {
  configuredVariants,
  extractBillingWebhookFields,
  isGenuineStarterMonthlyTrial,
  isLemonSqueezyTestMode,
  isUuid,
  type BillingWebhookFields,
} from '../_shared/billing.ts';
import { sendCapiEvent } from '../_shared/metaCapi.ts';

const admin = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '', {
  auth: { autoRefreshToken: false, persistSession: false },
});

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let difference = 0;
  for (let index = 0; index < a.length; index++) difference |= a.charCodeAt(index) ^ b.charCodeAt(index);
  return difference === 0;
}

async function sha256(value: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest)).map(byte => byte.toString(16).padStart(2, '0')).join('');
}

async function verifySignature(rawBody: string, signature: string, secret: string) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const digest = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(rawBody));
  const expected = Array.from(new Uint8Array(digest)).map(byte => byte.toString(16).padStart(2, '0')).join('');
  return safeEqual(expected, signature.toLowerCase());
}

function isIsoDate(value: string | null): value is string {
  return Boolean(value && Number.isFinite(Date.parse(value)));
}

async function findProfileId(event: BillingWebhookFields) {
  // Provider IDs are stronger identifiers than custom data for lifecycle events.
  // The database RPC still rejects a different subscription from overwriting an
  // active one when a delayed event falls back to the verified custom user ID.
  if (event.subscriptionId) {
    const { data, error } = await admin.from('profiles')
      .select('id')
      .eq('lemon_squeezy_subscription_id', event.subscriptionId)
      .maybeSingle();
    if (error) throw new Error(`subscription_profile_lookup_failed:${error.code}`);
    if (data?.id) return data.id as string;
  }

  if (isUuid(event.userId)) {
    const { data, error } = await admin.from('profiles').select('id').eq('id', event.userId).maybeSingle();
    if (error) throw new Error(`custom_user_profile_lookup_failed:${error.code}`);
    if (data?.id) return data.id as string;
  }

  if (event.customerId) {
    const { data, error } = await admin.from('profiles')
      .select('id')
      .eq('lemon_squeezy_customer_id', event.customerId)
      .maybeSingle();
    if (error) throw new Error(`customer_profile_lookup_failed:${error.code}`);
    if (data?.id) return data.id as string;
  }

  return null;
}

async function syncSubscription(event: BillingWebhookFields) {
  if (!event.variantId || !event.subscriptionId) throw new Error('subscription_missing_identity');
  const plan = configuredVariants(Deno.env.get)[event.variantId];
  if (!plan) {
    console.warn('Ignoring subscription event for an unmapped variant', { variantId: event.variantId });
    return;
  }

  const profileId = await findProfileId(event);
  if (!profileId) throw new Error('subscription_profile_not_found');
  const eventUpdatedAt = event.updatedAt ?? event.createdAt;
  if (!isIsoDate(eventUpdatedAt)) throw new Error('subscription_missing_event_timestamp');

  const { data: existing, error: existingError } = await admin.from('profiles')
    .select('subscription_tier, subscription_status, subscription_renews_at')
    .eq('id', profileId)
    .single();
  if (existingError) throw new Error(`subscription_state_lookup_failed:${existingError.code}`);

  const isExpired = event.eventName === 'subscription_expired' || event.status === 'expired';
  const currentPeriodEnd = event.status === 'on_trial'
    ? (event.trialEndsAt ?? event.renewsAt)
    : event.status === 'cancelled'
      ? (event.endsAt ?? event.renewsAt)
      : (event.renewsAt ?? event.endsAt);
  const isNewSubscription = event.eventName === 'subscription_created' || existing?.subscription_tier === 'free';
  const isMonthlyRenewal = plan.interval === 'monthly'
    && Boolean(existing?.subscription_renews_at)
    && Boolean(event.renewsAt)
    && existing?.subscription_renews_at !== event.renewsAt
    && existing?.subscription_status !== 'on_trial';
  const verifiedTrial = event.userId === profileId && isGenuineStarterMonthlyTrial(event, plan);

  const { data, error } = await admin.rpc('apply_lemon_squeezy_subscription_event', {
    p_user_id: profileId,
    p_event: {
      subscription_id: event.subscriptionId,
      customer_id: event.customerId,
      variant_id: event.variantId,
      tier: plan.tier,
      interval: plan.interval,
      status: event.status || (isExpired ? 'expired' : 'active'),
      current_period_end: currentPeriodEnd,
      renews_at: event.renewsAt,
      trial_ends_at: event.trialEndsAt,
      portal_url: event.portalUrl,
      updated_at: eventUpdatedAt,
      is_trial: verifiedTrial,
      reset_usage: isNewSubscription || isMonthlyRenewal,
      is_expired: isExpired,
    },
  });
  if (error) throw new Error(`subscription_sync_failed:${error.code}`);
  if (data === 'stale' || data === 'subscription_mismatch') {
    console.warn('Ignored out-of-order subscription event', { eventName: event.eventName, reason: data });
    return;
  }
  if (data !== 'applied') throw new Error(`subscription_sync_rejected:${String(data)}`);
}

async function syncPayment(event: BillingWebhookFields) {
  if (!event.subscriptionId) throw new Error('payment_missing_subscription');
  const profileId = await findProfileId(event);
  if (!profileId) throw new Error('payment_profile_not_found');
  // Recovery/failure events for the same invoice can share created_at. Prefer
  // updated_at so a delayed failure cannot overwrite a later recovery.
  const eventCreatedAt = event.updatedAt ?? event.createdAt;
  if (!isIsoDate(eventCreatedAt)) throw new Error('payment_missing_event_timestamp');

  const action = event.eventName === 'subscription_payment_failed'
    ? 'failed'
    : event.eventName === 'subscription_payment_recovered'
      ? 'recovered'
      : event.billingReason === 'renewal'
        ? 'renewal_succeeded'
        : 'recovered';
  const { data, error } = await admin.rpc('apply_lemon_squeezy_payment_event', {
    p_user_id: profileId,
    p_subscription_id: event.subscriptionId,
    p_event_created_at: eventCreatedAt,
    p_action: action,
  });
  if (error) throw new Error(`payment_sync_failed:${error.code}`);
  if (data === 'stale' || data === 'subscription_mismatch') {
    console.warn('Ignored out-of-order payment event', { eventName: event.eventName, reason: data });
    return;
  }
  if (data !== 'applied') throw new Error(`payment_sync_rejected:${String(data)}`);
}

type ClaimResult = 'claimed' | 'completed' | 'processing';
const supportedEvents = new Set([
  'subscription_created',
  'subscription_updated',
  'subscription_cancelled',
  'subscription_resumed',
  'subscription_paused',
  'subscription_unpaused',
  'subscription_expired',
  'subscription_payment_failed',
  'subscription_payment_recovered',
  'subscription_payment_success',
]);

async function claimWebhookEvent(eventHash: string, eventName: string): Promise<ClaimResult> {
  const { error: insertError } = await admin.from('billing_webhook_events')
    .insert({ event_hash: eventHash, event_name: eventName });
  if (!insertError) return 'claimed';
  if (insertError.code !== '23505') throw new Error(`event_claim_failed:${insertError.code}`);

  const { data: existing, error: existingError } = await admin.from('billing_webhook_events')
    .select('status, created_at')
    .eq('event_hash', eventHash)
    .maybeSingle();
  if (existingError) throw new Error(`event_claim_lookup_failed:${existingError.code}`);
  if (existing?.status === 'completed') return 'completed';

  // A process that died before cleanup must not block provider retries forever.
  const staleBefore = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  const { data: reclaimed, error: reclaimError } = await admin.from('billing_webhook_events')
    .update({ event_name: eventName, created_at: new Date().toISOString(), processed_at: null })
    .eq('event_hash', eventHash)
    .eq('status', 'processing')
    .lt('created_at', staleBefore)
    .select('event_hash')
    .maybeSingle();
  if (reclaimError) throw new Error(`event_reclaim_failed:${reclaimError.code}`);
  return reclaimed ? 'claimed' : 'processing';
}

Deno.serve(async (request) => {
  if (request.method !== 'POST') return new Response('Method Not Allowed', { status: 405 });
  const secret = Deno.env.get('LEMON_SQUEEZY_WEBHOOK_SECRET') ?? '';
  const signature = request.headers.get('x-signature') ?? '';
  const rawBody = await request.text();
  if (new TextEncoder().encode(rawBody).byteLength > 1_048_576) return new Response('Payload too large', { status: 413 });
  if (!secret) return new Response('Server misconfigured', { status: 500 });
  if (!signature || !(await verifySignature(rawBody, signature, secret))) {
    return new Response('Invalid signature', { status: 401 });
  }

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return new Response('Invalid JSON', { status: 400 });
  }

  const event = extractBillingWebhookFields(payload);
  if (!event.eventName) return new Response('Missing event name', { status: 400 });
  if (!supportedEvents.has(event.eventName)) return new Response('Unsupported event', { status: 400 });
  const expectedStoreId = Deno.env.get('LEMON_SQUEEZY_STORE_ID') ?? '';
  const expectedTestMode = isLemonSqueezyTestMode(Deno.env.get);
  if (!/^\d+$/.test(expectedStoreId)) return new Response('Server misconfigured', { status: 500 });
  if (event.storeId !== expectedStoreId || event.testMode !== expectedTestMode) {
    console.warn('Webhook environment mismatch', { eventName: event.eventName });
    return new Response('Webhook environment mismatch', { status: 400 });
  }
  const eventHash = await sha256(rawBody);

  let claim: ClaimResult;
  try {
    claim = await claimWebhookEvent(eventHash, event.eventName);
  } catch (error) {
    console.error('Webhook event claim failed', {
      eventName: event.eventName,
      reason: error instanceof Error ? error.message : 'unknown',
    });
    return new Response('Webhook event store unavailable', { status: 500 });
  }
  if (claim === 'completed') return Response.json({ received: true, duplicate: true });
  if (claim === 'processing') return new Response('Event already processing', { status: 500 });

  try {
    if (event.eventName.startsWith('subscription_') && !event.eventName.startsWith('subscription_payment_')) {
      await syncSubscription(event);
    } else {
      await syncPayment(event);
    }

    const { data: completed, error } = await admin.from('billing_webhook_events')
      .update({ status: 'completed', processed_at: new Date().toISOString() })
      .eq('event_hash', eventHash)
      .eq('status', 'processing')
      .select('event_hash')
      .maybeSingle();
    if (error || !completed) throw new Error(`event_completion_failed:${error?.code ?? 'not_claimed'}`);
    // Operational idempotency records do not need indefinite retention.
    const retentionCutoff = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString();
    const { error: retentionError } = await admin.from('billing_webhook_events')
      .delete().eq('status', 'completed').lt('processed_at', retentionCutoff);
    if (retentionError) console.warn('Webhook retention cleanup deferred', { code: retentionError.code });
    console.log('Billing event processed', {
      eventName: event.eventName,
      hasUserId: Boolean(event.userId),
      hasSubscriptionId: Boolean(event.subscriptionId),
    });

    // ── Meta CAPI: opt-in only & fire-and-forget (NEVER blocks the 200 OK) ─
    // Disabled by default. Fires only when host enables META_CAPI_ENABLED=true
    // AND the user explicitly granted tracking consent at checkout.
    if (event.eventName === 'subscription_created' && event.metaTrackingConsent) {
      try {
        const isTrial = event.status === 'on_trial' && Boolean(event.trialEndsAt);
        // Best-effort email lookup for Meta matching — failure is harmless.
        let userEmail: string | undefined;
        if (event.userId) {
          const { data: authUser } = await admin.auth.admin.getUserById(event.userId);
          userEmail = authUser?.user?.email ?? undefined;
        }
        await sendCapiEvent({
          eventName: isTrial ? 'StartTrial' : 'Subscribe',
          actionSource: 'system_generated',
          consentGranted: true,
          userData: userEmail ? { email: userEmail } : undefined,
          customData: {
            subscription_id: event.subscriptionId,
            variant_id: event.variantId,
            status: event.status,
          },
        });
      } catch (capiError) {
        // Swallow completely — Meta telemetry must never compromise payments.
        console.error('Meta CAPI fire-and-forget failed (non-fatal)', {
          reason: capiError instanceof Error ? capiError.message : 'unknown',
        });
      }
    }

    return Response.json({ received: true });
  } catch (error) {
    await admin.from('billing_webhook_events')
      .delete()
      .eq('event_hash', eventHash)
      .eq('status', 'processing');
    console.error('Billing event failed', {
      eventName: event.eventName,
      reason: error instanceof Error ? error.message : 'unknown',
    });
    return new Response('Webhook processing failed', { status: 500 });
  }
});
