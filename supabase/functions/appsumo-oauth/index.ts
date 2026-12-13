import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import {
  APPSUMO_API_BASE_URL,
  APPSUMO_OAUTH_LICENSE_URL,
  APPSUMO_TOKEN_URL,
  appSumoTierName,
  sha256Hex,
} from '../_shared/appsumo.ts';
import { corsHeaders, enforceIpRateLimit, enforceRateLimit, isAllowedBrowserOrigin } from '../_shared/security.ts';

const json = (request: Request, body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { ...corsHeaders(request), 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
});
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function safeAppUrl() {
  const value = Deno.env.get('APP_URL') ?? '';
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.hostname === 'localhost' ? url.origin : null;
  } catch { return null; }
}

function redirectToApp(path: string) {
  const appUrl = safeAppUrl();
  if (!appUrl) return new Response('Service is not configured.', { status: 503 });
  return new Response(null, {
    status: 302,
    headers: { Location: `${appUrl}${path}`, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' },
  });
}

function randomClaimToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(request) });

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const admin = supabaseUrl && serviceKey
    ? createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } })
    : null;

  if (request.method === 'GET') {
    const code = new URL(request.url).searchParams.get('code');
    // AppSumo pre-validates the redirect URL with an empty GET.
    if (!code) return new Response('QORE AppSumo activation endpoint is ready.', {
      status: 200, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
    });
    if (!admin) return redirectToApp('/redeem?error=activation_unavailable');

    const clientId = Deno.env.get('APPSUMO_CLIENT_ID') ?? '';
    const clientSecret = Deno.env.get('APPSUMO_CLIENT_SECRET') ?? '';
    const apiKey = Deno.env.get('APPSUMO_API_KEY') ?? '';
    const redirectUri = Deno.env.get('APPSUMO_REDIRECT_URI') ?? '';
    if (!clientId || !clientSecret || !apiKey || !redirectUri || code.length > 512) {
      return redirectToApp('/redeem?error=activation_unavailable');
    }

    const callbackRate = await enforceIpRateLimit(admin, request, 'appsumo-oauth', 30, 600);
    if (callbackRate.unavailable) return redirectToApp('/redeem?error=activation_unavailable');
    if (!callbackRate.allowed) return redirectToApp('/redeem?error=rate_limited');

    try {
      const tokenResponse = await fetch(APPSUMO_TOKEN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          client_id: clientId, client_secret: clientSecret, code,
          redirect_uri: redirectUri, grant_type: 'authorization_code',
        }),
      });
      if (!tokenResponse.ok) return redirectToApp('/redeem?error=activation_failed');
      const tokenPayload = await tokenResponse.json() as Record<string, unknown>;
      const accessToken = typeof tokenPayload.access_token === 'string' ? tokenPayload.access_token : '';
      if (!accessToken) return redirectToApp('/redeem?error=activation_failed');

      const oauthLicenseResponse = await fetch(
        `${APPSUMO_OAUTH_LICENSE_URL}?access_token=${encodeURIComponent(accessToken)}`,
        { headers: { Accept: 'application/json' } },
      );
      if (!oauthLicenseResponse.ok) return redirectToApp('/redeem?error=activation_failed');
      const oauthLicense = await oauthLicenseResponse.json() as Record<string, unknown>;
      const licenseKey = String(oauthLicense.license_key ?? '');
      if (!uuidPattern.test(licenseKey) || String(oauthLicense.status ?? '') !== 'active') {
        return redirectToApp('/redeem?error=license_inactive');
      }

      const licenseResponse = await fetch(`${APPSUMO_API_BASE_URL}/licenses/${encodeURIComponent(licenseKey)}`, {
        headers: { Accept: 'application/json', 'X-AppSumo-Licensing-Key': apiKey },
      });
      if (!licenseResponse.ok) return redirectToApp('/redeem?error=activation_failed');
      const license = await licenseResponse.json() as Record<string, unknown>;
      const tier = Number(license.tier);
      if (String(license.license_key ?? '') !== licenseKey
        || String(license.status ?? '') !== 'active'
        || !appSumoTierName(tier)) return redirectToApp('/redeem?error=license_inactive');

      const claimToken = randomClaimToken();
      const { data, error } = await admin.rpc('prepare_appsumo_oauth_claim', {
        p_license_key: licenseKey,
        p_tier: tier,
        p_claim_hash: await sha256Hex(claimToken),
        p_expires_at: new Date(Date.now() + 15 * 60_000).toISOString(),
      });
      if (error || data !== 'created') {
        console.error('AppSumo OAuth claim preparation failed', { code: error?.code ?? String(data) });
        return redirectToApp(data === 'license_not_active' ? '/redeem?error=license_inactive' : '/redeem?error=activation_failed');
      }
      return redirectToApp(`/redeem?claim=${encodeURIComponent(claimToken)}`);
    } catch {
      return redirectToApp('/redeem?error=activation_failed');
    }
  }

  if (request.method !== 'POST') return json(request, { error: 'Method not allowed.' }, 405);
  if (!isAllowedBrowserOrigin(request)) return json(request, { error: 'Origin not allowed.' }, 403);
  if (Number(request.headers.get('content-length') ?? 0) > 4_096) {
    return json(request, { error: 'Request is too large.' }, 413);
  }
  if (!admin) return json(request, { error: 'Service is not configured.' }, 503);
  const token = (request.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  const { data: { user }, error: authError } = await admin.auth.getUser(token);
  if (authError || !user) return json(request, { error: 'Authentication required.' }, 401);

  const rate = await enforceRateLimit(admin, request, 'appsumo-claim', user.id, {
    userLimit: 10, ipLimit: 30, windowSeconds: 600,
  });
  if (rate.unavailable) return json(request, { error: 'Redemption protection is unavailable.' }, 503);
  if (!rate.allowed) return json(request, { error: 'Too many attempts. Please wait and try again.', code: 'rate_limited' }, 429);

  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return json(request, { error: 'Invalid request.' }, 400); }
  const claimToken = typeof body.claim === 'string' ? body.claim : '';
  if (!/^[A-Za-z0-9_-]{40,100}$/.test(claimToken)) return json(request, { state: 'invalid' }, 400);
  const { data, error } = await admin.rpc('claim_appsumo_license', {
    p_user_id: user.id,
    p_claim_hash: await sha256Hex(claimToken),
  });
  if (error) {
    console.error('AppSumo claim failed', { code: error.code });
    return json(request, { error: 'Activation could not be completed.' }, 503);
  }
  const state = String(data?.state ?? 'invalid');
  if (state === 'claimed' || state === 'already_claimed') return json(request, data);
  if (state === 'claimed_by_another' || state === 'account_has_license') return json(request, data, 409);
  if (state === 'deactivated') return json(request, data, 410);
  if (state === 'expired') return json(request, data, 410);
  return json(request, { state: 'invalid' }, 400);
});
