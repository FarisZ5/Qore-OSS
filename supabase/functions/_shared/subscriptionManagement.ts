import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { isLemonSqueezyTestMode, PLAN_IDS, type BillingInterval, type PlanId, variantFor } from './billing.ts';
import { corsHeaders, enforceRateLimit, isAllowedBrowserOrigin } from './security.ts';

export type SubscriptionAction = 'update' | 'cancel' | 'resume';

function json(request: Request, body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(request), 'Content-Type': 'application/json' },
  });
}

export async function handleSubscriptionAction(request: Request, action: SubscriptionAction) {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(request) });
  if (!isAllowedBrowserOrigin(request)) return json(request, { error: 'Origin not allowed.' }, 403);
  if (request.method !== 'POST') return json(request, { error: 'Method not allowed.' }, 405);
  if (Number(request.headers.get('content-length') ?? 0) > 4096) return json(request, { error: 'Request is too large.' }, 413);

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const apiKey = Deno.env.get('LEMON_SQUEEZY_API_KEY') ?? '';
  const storeId = Deno.env.get('LEMON_SQUEEZY_STORE_ID') ?? '';
  if (!supabaseUrl || !serviceKey || !apiKey || !/^\d+$/.test(storeId)) {
    return json(request, { error: 'Subscription management is not configured.' }, 503);
  }

  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
  const token = (request.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  const { data: { user }, error: authError } = await admin.auth.getUser(token);
  if (authError || !user) return json(request, { error: 'Authentication required.' }, 401);
  const rate = await enforceRateLimit(admin, request, `subscription-${action}`, user.id, {
    userLimit: 10, ipLimit: 40, windowSeconds: 600,
  });
  if (rate.unavailable) return json(request, { error: 'Subscription protection is temporarily unavailable.' }, 503);
  if (!rate.allowed) return json(request, { error: 'Too many subscription requests. Please wait and try again.' }, 429);

  const { data: profile, error: profileError } = await admin.from('profiles')
    .select('lemon_squeezy_subscription_id, subscription_status, current_period_end')
    .eq('id', user.id)
    .maybeSingle();
  if (profileError) {
    console.error('Subscription profile lookup failed', { action, code: profileError.code });
    return json(request, { error: 'Subscription state could not be verified.' }, 503);
  }
  const subscriptionId = String(profile?.lemon_squeezy_subscription_id ?? '');
  if (!/^\d+$/.test(subscriptionId)) return json(request, { error: 'No provider subscription was found for this account.' }, 409);

  const status = String(profile?.subscription_status ?? 'inactive').toLowerCase();
  if (action === 'cancel' && !['active', 'on_trial', 'past_due', 'unpaid'].includes(status)) {
    return json(request, { error: 'This subscription cannot be canceled in its current state.' }, 409);
  }
  if (action === 'resume' && status !== 'cancelled') {
    return json(request, { error: 'Only a pending cancellation can be resumed.' }, 409);
  }
  if (action === 'resume' && profile?.current_period_end && Date.parse(profile.current_period_end) <= Date.now()) {
    return json(request, { error: 'This subscription has already expired.' }, 409);
  }
  if (action === 'update' && !['active', 'on_trial'].includes(status)) {
    return json(request, { error: 'This subscription cannot be changed in its current state.' }, 409);
  }

  let attributes: Record<string, unknown> | undefined;
  if (action === 'update') {
    let body: { planId?: string; interval?: string };
    try { body = await request.json(); } catch { return json(request, { error: 'Invalid request.' }, 400); }
    if (!PLAN_IDS.includes(body.planId as PlanId) || !['monthly', 'annual'].includes(body.interval ?? '')) {
      return json(request, { error: 'Choose a valid plan and billing interval.' }, 400);
    }
    const variantId = variantFor(body.planId as PlanId, body.interval as BillingInterval, Deno.env.get);
    if (!/^\d+$/.test(variantId)) return json(request, { error: 'This plan is not configured for subscription changes.' }, 503);
    attributes = { variant_id: Number(variantId) };
  } else if (action === 'resume') {
    attributes = { cancelled: false };
  }

  try {
    const response = await fetch(`https://api.lemonsqueezy.com/v1/subscriptions/${subscriptionId}`, {
      method: action === 'cancel' ? 'DELETE' : 'PATCH',
      headers: {
        Accept: 'application/vnd.api+json',
        'Content-Type': 'application/vnd.api+json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: action === 'cancel' ? undefined : JSON.stringify({
        data: { type: 'subscriptions', id: subscriptionId, attributes },
      }),
    });
    let result: { data?: { id?: string; attributes?: { store_id?: number; test_mode?: boolean } } } = {};
    try { result = await response.json() as typeof result; } catch { /* provider HTML is never returned */ }
    if (!response.ok) {
      console.error('Subscription provider rejected request', { action, status: response.status });
      return json(request, { error: 'The subscription request was rejected. Please try again or use the billing portal.' }, 502);
    }
    const providerAttributes = result.data?.attributes;
    const expectedTestMode = isLemonSqueezyTestMode(Deno.env.get);
    if (String(result.data?.id ?? '') !== subscriptionId
        || String(providerAttributes?.store_id ?? '') !== storeId
        || providerAttributes?.test_mode !== expectedTestMode) {
      console.error('Subscription provider identity mismatch', { action });
      return json(request, { error: 'The provider response could not be verified.' }, 502);
    }
    return json(request, { success: true });
  } catch (error) {
    console.error('Subscription provider request failed', {
      action, reason: error instanceof Error ? error.name : 'unknown',
    });
    return json(request, { error: 'The payment provider could not be reached.' }, 502);
  }
}

