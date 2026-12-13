# Security Policy

## Reporting a Vulnerability

If you discover a security vulnerability in **Qore-OSS**, please report it privately to the repository maintainers rather than opening a public issue.

Please include:
- A clear description of the vulnerability and its potential impact.
- Step-by-step reproduction instructions or a minimal proof of concept.
- Any affected files, Edge Functions, or database migrations.

**Do not** test vulnerabilities against third-party or production infrastructure, and **do not** include live credentials, customer data, or private keys in reports.

---

## Security Architecture & Controls

1. **Client Bundle Isolation**
   - `vite.config.ts` disables broad environment variable prefixes and uses an explicit allowlist (`PUBLIC_ENV_ALLOWLIST`) so server-side secrets (`GEMINI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `LEMON_SQUEEZY_*`, `APPSUMO_*`, `META_CAPI_ACCESS_TOKEN`) cannot enter frontend builds.
2. **Database & Row-Level Security (RLS)**
   - RLS is enabled on `profiles`, `clients`, `workout_plans`, `exercises`, `ai_generation_requests`, `billing_webhook_events`, `edge_rate_limits`, and AppSumo licensing tables.
   - Authenticated browser users have `UPDATE` granted only on `profiles(full_name)`. Subscription tier, billing status, trial flags, and AI usage counters are server-owned and mutated only via `SECURITY DEFINER` RPCs restricted to `service_role`.
   - Active client counts are enforced atomically in PostgreSQL (`enforce_client_plan_limit`).
3. **Edge Function Hardening**
   - `corsHeaders` and `isAllowedBrowserOrigin` restrict browser requests strictly to `APP_URL` and `ALLOWED_ORIGINS` (plus `localhost`/`127.0.0.1` only when explicitly enabled).
   - `generate-workout` enforces JWT authentication, per-user and per-IP rate limits (`check_edge_rate_limit`), 16 KB UTF-8 body limits, strict schema validation, and medical-clearance checks.
   - `lemon-squeezy-webhook` verifies HMAC-SHA256 signatures with constant-time comparison, enforces store ID and test-mode parity, and deduplicates events via `billing_webhook_events`.
   - `appsumo-webhook` verifies HMAC-SHA256 signatures, enforces timestamp freshness (`isFreshWebhookTimestamp`), and deduplicates events via `appsumo_license_events`.
4. **Privacy & Tracking Consent**
   - Meta Pixel and Meta Conversions API (CAPI) are disabled by default and require both host opt-in and explicit user consent before any tracking script loads or event fires.
5. **Safe Billing Defaults**
   - Lemon Squeezy integrations default to test mode (`LEMON_SQUEEZY_TEST_MODE !== 'false'`) and ship with zero hardcoded store or variant IDs.
