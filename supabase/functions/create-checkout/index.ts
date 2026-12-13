import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import {
  BillingInterval,
  checkoutOptions,
  isLemonSqueezyTestMode,
  isStarterMonthly,
  PLAN_IDS,
  PlanId,
  releaseStarterTrialReservation,
  variantFor,
} from '../_shared/billing.ts';
import { corsHeaders, enforceRateLimit, isAllowedBrowserOrigin } from '../_shared/security.ts';

const json = (request: Request, body: Record<string, unknown>, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { ...corsHeaders(request), 'Content-Type': 'application/json' },
});

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(request) });
  if (!isAllowedBrowserOrigin(request)) return json(request, { error: 'Origin not allowed.' }, 403);
  if (request.method !== 'POST') return json(request, { error: 'Method not allowed.' }, 405);

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const apiKey = Deno.env.get('LEMON_SQUEEZY_API_KEY') ?? '';
  const storeId = Deno.env.get('LEMON_SQUEEZY_STORE_ID') ?? '';
  const appUrl = (Deno.env.get('APP_URL') ?? '').replace(/\/$/, '');
  if (!supabaseUrl || !serviceKey || !apiKey || !storeId || !appUrl) {
    return json(request, { error: 'Secure checkout is not configured.' }, 503);
  }

  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
  const token = (request.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  const { data: { user }, error: authError } = await admin.auth.getUser(token);
  if (authError || !user) return json(request, { error: 'Authentication required.' }, 401);
  const rate = await enforceRateLimit(admin, request, 'create-checkout', user.id, {
    userLimit: 5, ipLimit: 20, windowSeconds: 600,
  });
  if (rate.unavailable) return json(request, { error: 'Checkout protection is temporarily unavailable.' }, 503);
  if (!rate.allowed) return json(request, { error: 'Too many checkout attempts. Please wait and try again.' }, 429);

  let body: { planId?: string; interval?: string; metaTrackingConsent?: boolean };
  try { body = await request.json(); } catch { return json(request, { error: 'Invalid request.' }, 400); }
  if (!PLAN_IDS.includes(body.planId as PlanId) || !['monthly', 'annual'].includes(body.interval ?? '')) {
    return json(request, { error: 'Choose a valid plan and billing interval.' }, 400);
  }
  const planId = body.planId as PlanId;
  const interval = body.interval as BillingInterval;
  const metaTrackingConsent = body.metaTrackingConsent === true;
  const variantId = variantFor(planId, interval, Deno.env.get);
  if (!/^\d+$/.test(variantId)) return json(request, { error: 'This plan is not configured for secure checkout yet.' }, 503);

  const { data: profile, error: profileError } = await admin.from('profiles')
    .select('subscription_status, subscription_tier, lemon_squeezy_subscription_id')
    .eq('id', user.id)
    .maybeSingle();
  if (profileError) {
    console.error('Billing profile lookup failed', { code: profileError.code, message: profileError.message });
    return json(request, { error: 'Subscription eligibility could not be verified. Please try again.' }, 503);
  }
  if (!profile) {
    return json(request, { error: 'Your billing profile is not ready yet. Please sign out, sign in, and try again.' }, 409);
  }
  const isPaidActive =
    Boolean(profile.lemon_squeezy_subscription_id) &&
    profile.subscription_tier !== 'free' &&
    !['expired', 'inactive'].includes(String(profile.subscription_status ?? ''));
  if (isPaidActive) {
    return json(request, { error: 'This account already has a provider subscription. Change it from the billing page instead.' }, 409);
  }

  let trialEligible = false;
  if (isStarterMonthly(planId, interval)) {
    const { data, error } = await admin.rpc('reserve_starter_trial', { p_user_id: user.id });
    if (error) {
      console.error('Starter trial reservation failed', { code: error.code, message: error.message });
      return json(request, { error: 'Trial eligibility could not be verified. Please try again.' }, 503);
    }
    trialEligible = data === true;
  }

  try {
    let validatedAppUrl: string;
    try {
      const parsedAppUrl = new URL(appUrl);
      if (parsedAppUrl.protocol !== 'https:' && parsedAppUrl.hostname !== 'localhost' && parsedAppUrl.hostname !== '127.0.0.1') {
        throw new Error('invalid_app_url');
      }
      validatedAppUrl = parsedAppUrl.origin;
    } catch {
      return json(request, { error: 'Secure checkout is not configured.' }, 503);
    }

    const testMode = isLemonSqueezyTestMode(Deno.env.get);
    const origin = request.headers.get('Origin');
    const redirectBase = (testMode && origin && isAllowedBrowserOrigin(request) && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin))
      ? origin
      : validatedAppUrl;

    const response = await fetch('https://api.lemonsqueezy.com/v1/checkouts', {
      method: 'POST',
      headers: {
        Accept: 'application/vnd.api+json',
        'Content-Type': 'application/vnd.api+json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        data: {
          type: 'checkouts',
          attributes: {
            test_mode: testMode,
            product_options: {
              enabled_variants: [Number(variantId)],
              redirect_url: `${redirectBase}/dashboard/subscription?checkout=complete`,
            },
            checkout_options: checkoutOptions(trialEligible),
            checkout_data: {
              email: user.email,
              custom: {
                user_id: user.id,
                starter_trial_reserved: trialEligible ? 'true' : 'false',
                meta_tracking_consent: metaTrackingConsent ? 'true' : 'false',
              },
            },
            expires_at: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
            preview: true,
          },
          relationships: {
            store: { data: { type: 'stores', id: storeId } },
            variant: { data: { type: 'variants', id: variantId } },
          },
        },
      }),
    });
    let checkout: { data?: { attributes?: { url?: string } } } = {};
    try {
      checkout = await response.json() as typeof checkout;
    } catch {
      // A provider error page is not safe or useful to return to the browser.
    }
    if (!response.ok) {
      await releaseStarterTrialReservation(
        (name, args) => admin.rpc(name, args),
        user.id,
        trialEligible,
      );
      console.error('Checkout provider rejected request', { status: response.status, planId, interval });
      return json(request, { error: 'Secure checkout could not be created. Please try again.' }, 502);
    }
    const url = checkout?.data?.attributes?.url;
    if (!url) throw new Error('missing_checkout_url');
    return json(request, { url, trialEligible });
  } catch (error) {
    await releaseStarterTrialReservation(
      (name, args) => admin.rpc(name, args),
      user.id,
      trialEligible,
    );
    console.error('Checkout creation failed', error instanceof Error ? error.message : 'unknown');
    return json(request, { error: 'Secure checkout could not be created. Please try again.' }, 502);
  }
});
