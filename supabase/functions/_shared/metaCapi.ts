/**
 * Meta Conversions API (CAPI) helper for Supabase Edge Functions.
 *
 * Disabled by default in Qore-OSS: requires META_CAPI_ENABLED="true",
 * META_PIXEL_ID, META_CAPI_ACCESS_TOKEN, and explicit per-event user consent.
 * Every call is fire-and-forget with a strict 3-second timeout so it can
 * never stall or break the payment pipeline.
 */

interface CapiUserData {
  /** Plain-text email — will be SHA-256 hashed before sending. */
  email?: string;
  /** Client IP address for matching. */
  clientIpAddress?: string;
  /** Client User-Agent for matching. */
  clientUserAgent?: string;
}

interface CapiEvent {
  eventName: string;
  eventId?: string;
  eventTime?: number;
  eventSourceUrl?: string;
  actionSource?: 'website' | 'email' | 'app' | 'system_generated';
  consentGranted?: boolean;
  userData?: CapiUserData;
  customData?: Record<string, unknown>;
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(value.trim().toLowerCase()),
  );
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function hashUserData(raw: CapiUserData) {
  const hashed: Record<string, string> = {};
  if (raw.email) hashed.em = await sha256Hex(raw.email);
  if (raw.clientIpAddress) hashed.client_ip_address = raw.clientIpAddress;
  if (raw.clientUserAgent) hashed.client_user_agent = raw.clientUserAgent;
  return hashed;
}

const CAPI_TIMEOUT_MS = 3_000;

export async function sendCapiEvent(event: CapiEvent): Promise<boolean> {
  const capiEnabled = Deno.env.get('META_CAPI_ENABLED') === 'true';
  const pixelId = Deno.env.get('META_PIXEL_ID') ?? '';
  const accessToken = Deno.env.get('META_CAPI_ACCESS_TOKEN') ?? '';

  if (!capiEnabled || !event.consentGranted || !pixelId || !accessToken || !/^\d+$/.test(pixelId)) {
    return false;
  }

  try {
    const userData = event.userData ? await hashUserData(event.userData) : {};

    const payload = {
      access_token: accessToken,
      data: [
        {
          event_name: event.eventName,
          event_time: event.eventTime ?? Math.floor(Date.now() / 1000),
          event_id: event.eventId ?? crypto.randomUUID(),
          event_source_url: event.eventSourceUrl,
          action_source: event.actionSource ?? 'website',
          user_data: userData,
          custom_data: event.customData,
        },
      ],
    };

    const response = await fetch(
      `https://graph.facebook.com/v21.0/${pixelId}/events`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(CAPI_TIMEOUT_MS),
      },
    );

    if (!response.ok) {
      const body = await response.text().catch(() => '(unreadable)');
      console.error('Meta CAPI request failed', {
        status: response.status,
        eventName: event.eventName,
        body: body.slice(0, 500),
      });
      return false;
    }

    return true;
  } catch (error) {
    console.error('Meta CAPI error (non-fatal)', {
      eventName: event.eventName,
      reason: error instanceof Error ? error.message : 'unknown',
    });
    return false;
  }
}
