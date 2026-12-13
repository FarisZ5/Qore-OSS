import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import {
  isFreshWebhookTimestamp,
  parseAppSumoWebhook,
  sha256Hex,
  verifyAppSumoWebhookSignature,
} from '../_shared/appsumo.ts';

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
});

Deno.serve(async (request) => {
  if (request.method !== 'POST') return json({ success: false }, 405);
  const contentLength = Number(request.headers.get('content-length') ?? 0);
  if (contentLength > 32_768) return json({ success: false }, 413);

  const apiKey = Deno.env.get('APPSUMO_API_KEY') ?? '';
  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  if (!apiKey || !supabaseUrl || !serviceKey) return json({ success: false }, 503);

  const rawBody = await request.text();
  if (new TextEncoder().encode(rawBody).byteLength > 32_768) return json({ success: false }, 413);
  const timestamp = request.headers.get('X-Appsumo-Timestamp');
  if (!isFreshWebhookTimestamp(timestamp)) return json({ success: false }, 401);
  const signatureValid = await verifyAppSumoWebhookSignature(
    apiKey,
    timestamp,
    rawBody,
    request.headers.get('X-Appsumo-Signature'),
  );
  if (!signatureValid) return json({ success: false }, 401);

  let rawPayload: unknown;
  try { rawPayload = JSON.parse(rawBody); } catch { return json({ success: false }, 400); }
  const payload = parseAppSumoWebhook(rawPayload);
  if (!payload) return json({ success: false }, 400);

  // Portal validation payloads contain placeholder data and must never grant access.
  if (payload.test) return json({ event: payload.event, success: true });

  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
  const { data, error } = await admin.rpc('apply_appsumo_license_event', {
    p_event_hash: await sha256Hex(rawBody),
    p_license_key: payload.licenseKey,
    p_previous_license_key: payload.previousLicenseKey,
    p_event_type: payload.event,
    p_tier: payload.tier,
    p_event_timestamp_ms: payload.eventTimestampMs,
    p_license_created_at_ms: payload.licenseCreatedAtMs,
    p_reason: payload.reason,
  });
  if (error || !['applied', 'duplicate'].includes(String(data))) {
    console.error('AppSumo webhook processing failed', { code: error?.code ?? String(data) });
    return json({ event: payload.event, success: false }, 503);
  }
  return json({ event: payload.event, success: true });
});
