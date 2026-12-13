type AdminClient = {
  rpc: (name: string, args: Record<string, unknown>) => PromiseLike<{
    data: unknown;
    error: { code?: string; message?: string } | null;
  }>;
};

function configuredOrigins(): Set<string> {
  const values = [Deno.env.get('APP_URL'), ...(Deno.env.get('ALLOWED_ORIGINS') ?? '').split(',')];
  const origins = new Set<string>();
  for (const value of values) {
    if (!value?.trim()) continue;
    try {
      const parsed = new URL(value.trim());
      if (parsed.protocol === 'https:' || isLocalhostHostname(parsed.hostname)) {
        origins.add(parsed.origin);
      }
    } catch {
      /* invalid configuration is ignored */
    }
  }
  return origins;
}

function isLocalhostHostname(hostname: string): boolean {
  return hostname === 'localhost' || hostname === '127.0.0.1';
}

function allowLocalhostOrigins(): boolean {
  if (Deno.env.get('ALLOW_LOCALHOST_ORIGINS') === 'true') return true;
  const appUrl = Deno.env.get('APP_URL') ?? '';
  try {
    return isLocalhostHostname(new URL(appUrl.trim()).hostname);
  } catch {
    return false;
  }
}

function isAllowedOrigin(origin: string | null): boolean {
  if (!origin) return true;
  if (allowLocalhostOrigins() && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
    return true;
  }
  return configuredOrigins().has(origin);
}

export function corsHeaders(request: Request): Record<string, string> {
  const origin = request.headers.get('Origin');
  const allowed = isAllowedOrigin(origin);
  const headers: Record<string, string> = {
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin',
  };
  if (origin && allowed) {
    headers['Access-Control-Allow-Origin'] = origin;
  }
  return headers;
}

export function isAllowedBrowserOrigin(request: Request): boolean {
  const origin = request.headers.get('Origin');
  return isAllowedOrigin(origin);
}

async function sha256(value: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('');
}

function clientAddress(request: Request) {
  return request.headers.get('cf-connecting-ip')
    ?? request.headers.get('x-real-ip')
    ?? request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
    ?? 'unknown';
}

export async function enforceRateLimit(
  admin: AdminClient,
  request: Request,
  scope: string,
  userId: string,
  options: { userLimit: number; ipLimit: number; windowSeconds: number },
) {
  const [userHash, ipHash] = await Promise.all([
    sha256(`user:${scope}:${userId}`),
    sha256(`ip:${scope}:${clientAddress(request)}`),
  ]);
  const [userResult, ipResult] = await Promise.all([
    admin.rpc('check_edge_rate_limit', {
      p_scope: `${scope}:user`, p_key_hash: userHash,
      p_limit: options.userLimit, p_window_seconds: options.windowSeconds,
    }),
    admin.rpc('check_edge_rate_limit', {
      p_scope: `${scope}:ip`, p_key_hash: ipHash,
      p_limit: options.ipLimit, p_window_seconds: options.windowSeconds,
    }),
  ]);
  if (userResult.error || ipResult.error) return { allowed: false, unavailable: true };
  return { allowed: userResult.data === true && ipResult.data === true, unavailable: false };
}

export async function enforceIpRateLimit(
  admin: AdminClient,
  request: Request,
  scope: string,
  limit: number,
  windowSeconds: number,
) {
  const ipHash = await sha256(`ip:${scope}:${clientAddress(request)}`);
  const result = await admin.rpc('check_edge_rate_limit', {
    p_scope: `${scope}:ip`, p_key_hash: ipHash,
    p_limit: limit, p_window_seconds: windowSeconds,
  });
  if (result.error) return { allowed: false, unavailable: true };
  return { allowed: result.data === true, unavailable: false };
}
