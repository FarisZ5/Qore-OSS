export const PLAN_IDS = ['starter', 'pro', 'elite'] as const;
export type PlanId = typeof PLAN_IDS[number];
export type BillingInterval = 'monthly' | 'annual';

export type VariantPlan = { tier: string; interval: BillingInterval };

/**
 * Billing operates in test mode by default in self-hosted installations.
 * Live billing requires explicitly setting LEMON_SQUEEZY_TEST_MODE="false".
 */
export function isLemonSqueezyTestMode(getEnv: (name: string) => string | undefined): boolean {
  return getEnv('LEMON_SQUEEZY_TEST_MODE') !== 'false';
}

export function isStarterMonthly(planId: string, interval: string) {
  return planId === 'starter' && interval === 'monthly';
}

export function checkoutOptions(trialEligible: boolean) {
  return { subscription_preview: true, skip_trial: !trialEligible };
}

export function configuredVariants(getEnv: (name: string) => string | undefined) {
  const result: Record<string, VariantPlan> = {};
  for (const tier of PLAN_IDS) {
    for (const interval of ['monthly', 'annual'] as const) {
      const id = getEnv(`LEMON_SQUEEZY_VARIANT_${tier.toUpperCase()}_${interval.toUpperCase()}`);
      if (id && /^\d+$/.test(id)) result[id] = { tier, interval };
    }
  }
  const legacyStudioId = getEnv('LEMON_SQUEEZY_VARIANT_STUDIO_MONTHLY');
  if (legacyStudioId && /^\d+$/.test(legacyStudioId)) {
    result[legacyStudioId] = { tier: 'studio', interval: 'monthly' };
  }
  return result;
}

export function variantFor(
  planId: PlanId,
  interval: BillingInterval,
  getEnv: (name: string) => string | undefined,
) {
  const configured = getEnv(`LEMON_SQUEEZY_VARIANT_${planId.toUpperCase()}_${interval.toUpperCase()}`);
  return configured && /^\d+$/.test(configured) ? configured : '';
}

export type BillingWebhookFields = {
  eventName: string;
  storeId: string | null;
  testMode: boolean | null;
  userId: string | null;
  trialReserved: boolean;
  metaTrackingConsent: boolean;
  customerId: string | null;
  subscriptionId: string | null;
  variantId: string | null;
  status: string;
  renewsAt: string | null;
  endsAt: string | null;
  trialEndsAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  billingReason: string | null;
  portalUrl: string | null;
};

function optionalString(value: unknown) {
  return value === null || value === undefined || value === '' ? null : String(value);
}

export function sanitizeLemonSqueezyPortalUrl(value: unknown): string | null {
  const raw = optionalString(value);
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();
    const isAllowed =
      host === 'lemonsqueezy.com' ||
      host.endsWith('.lemonsqueezy.com') ||
      host === 'lmsqueezy.com' ||
      host.endsWith('.lmsqueezy.com');
    return isAllowed ? parsed.href : null;
  } catch {
    return null;
  }
}

export function extractBillingWebhookFields(payload: Record<string, unknown>): BillingWebhookFields {
  const meta = payload.meta as Record<string, unknown> | undefined;
  const data = payload.data as Record<string, unknown> | undefined;
  const attributes = data?.attributes as Record<string, unknown> | undefined;
  const custom = meta?.custom_data as Record<string, unknown> | undefined;
  const urls = attributes?.urls as Record<string, unknown> | undefined;
  return {
    eventName: String(meta?.event_name ?? ''),
    storeId: optionalString(attributes?.store_id),
    testMode: typeof attributes?.test_mode === 'boolean' ? attributes.test_mode : null,
    userId: optionalString(custom?.user_id),
    trialReserved: String(custom?.starter_trial_reserved ?? '').toLowerCase() === 'true',
    metaTrackingConsent: String(custom?.meta_tracking_consent ?? '').toLowerCase() === 'true',
    customerId: optionalString(attributes?.customer_id),
    subscriptionId: data?.type === 'subscriptions' && data.id
      ? String(data.id)
      : optionalString(attributes?.subscription_id),
    variantId: optionalString(attributes?.variant_id),
    status: String(attributes?.status ?? ''),
    renewsAt: optionalString(attributes?.renews_at),
    endsAt: optionalString(attributes?.ends_at),
    trialEndsAt: optionalString(attributes?.trial_ends_at),
    createdAt: optionalString(attributes?.created_at),
    updatedAt: optionalString(attributes?.updated_at),
    billingReason: optionalString(attributes?.billing_reason),
    portalUrl: sanitizeLemonSqueezyPortalUrl(urls?.customer_portal),
  };
}

export function isGenuineStarterMonthlyTrial(event: BillingWebhookFields, plan: VariantPlan) {
  return event.trialReserved
    && plan.tier === 'starter'
    && plan.interval === 'monthly'
    && event.status === 'on_trial'
    && Boolean(event.trialEndsAt);
}

export function isUuid(value: string | null): value is string {
  return Boolean(value && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value));
}

type RpcResult = { error: { code?: string; message?: string } | null };

export async function releaseStarterTrialReservation(
  rpc: (name: string, args: { p_user_id: string }) => PromiseLike<RpcResult>,
  userId: string,
  reserved: boolean,
  logError: (message: string, details: Record<string, unknown>) => void = console.error,
) {
  if (!reserved) return false;
  try {
    const { error } = await rpc('release_starter_trial_reservation', { p_user_id: userId });
    if (error) {
      logError('Starter trial reservation release failed', { code: error.code, message: error.message });
      return false;
    }
    return true;
  } catch (error) {
    logError('Starter trial reservation release failed', {
      message: error instanceof Error ? error.message : 'unknown',
    });
    return false;
  }
}
