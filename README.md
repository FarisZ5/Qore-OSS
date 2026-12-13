# Qore-OSS

Qore-OSS is the self-hostable open-source edition of **QORE®**, a workspace for fitness coaches to organize clients, build editable workout programs, compute nutrition targets, and export PDFs with exercise tutorial QR codes.

> **Note:** This edition is configured for independent self-hosting. All integrations (Supabase, Google Gemini, Lemon Squeezy, AppSumo, and optional Meta analytics) require credentials supplied by the installation owner. Meta tracking is disabled by default, and billing defaults to test mode.

---

## Features

- **Workout Builder & PDF Export**: Multi-day workout builder with sets, reps, RPE, coach notes, custom branding, and QR codes generated client-side via `jspdf` and `qrcode`.
- **AI Workout Drafts (Optional)**: Server-side Google Gemini integration inside a rate-limited Supabase Edge Function (`generate-workout`) with strict input/schema validation and medical-clearance screening.
- **Client Management**: Coach-isolated client roster with progress tracking, measurements, tags, nutrition targets, and Row-Level Security (RLS) enforcement.
- **Fitness Calculators**: BMR, TDEE, macronutrient, and body composition calculators.
- **Billing & Licensing (Optional)**: Lemon Squeezy subscription checkout/webhooks (test mode by default) and AppSumo Licensing v2 OAuth/webhooks.

---

## Prerequisites

- **Node.js** 20+ and **npm**
- A **Supabase** project (cloud or self-hosted via Docker / Supabase CLI)
- Optional:
  - Google Gemini API key (for AI workout generation)
  - Lemon Squeezy test/live store & variants (for subscription billing)
  - AppSumo Licensing v2 credentials (for lifetime license redemption)

---

## Quick Start (Local Development)

1. **Install dependencies:**
   ```bash
   npm ci
   ```

2. **Configure environment variables:**
   ```bash
   cp .env.example .env.local
   ```
   Fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from your own Supabase project (`Settings -> API`). Never add server secrets (`GEMINI_API_KEY`, `LEMON_SQUEEZY_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, etc.) with a `VITE_` prefix.

3. **Run type checking, tests, and dev server:**
   ```bash
   npm run typecheck
   npm test
   npm run dev
   ```

---

## Independent Supabase Setup

1. Create a fresh Supabase project (do not reuse shared or production credentials).
2. Apply all migrations in `supabase/migrations/` in chronological order:
   - `20260727000000_initial_schema.sql`
   - `20260727150000_starter_trial_billing_hardening.sql`
   - `20260727163000_profile_write_permissions.sql`
   - `20260727170000_ai_usage_rls_and_rate_limits.sql`
   - `20260727171000_operational_record_retention.sql`
   - `20260730180000_ai_generation_recovery.sql`
   - `20260827013000_subscription_consistency_trigger.sql`
   - `20260907120000_appsumo_licensing.sql`
3. Deploy the Supabase Edge Functions in `supabase/functions/` and configure their secrets using `supabase secrets set` (refer to `.env.example`).
4. Note: `supabase/config.toml` sets `verify_jwt = false` only for `appsumo-webhook` (which enforces HMAC-SHA256 + timestamp freshness) and `appsumo-oauth` (which performs OAuth token exchange on `GET` and validates user JWTs on `POST`).

---

## Security Defaults

- **Explicit Client Env Allowlist**: `vite.config.ts` disables broad `VITE_*` prefix loading and exposes only explicitly allowlisted public variables (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_APP_URL`, `VITE_SUPPORT_EMAIL`, `VITE_ENABLE_META_PIXEL`, `VITE_META_PIXEL_ID`).
- **Meta Tracking Disabled by Default**: No Meta Pixel script is loaded unless the owner sets `VITE_ENABLE_META_PIXEL="true"` with a valid numeric `VITE_META_PIXEL_ID` **and** the visitor grants explicit consent via the privacy banner. Server-side CAPI requires `META_CAPI_ENABLED="true"` and recorded consent.
- **Billing Test Mode by Default**: `LEMON_SQUEEZY_TEST_MODE` defaults to `"true"`. Live billing requires explicitly setting `LEMON_SQUEEZY_TEST_MODE="false"` and owner-configured variant IDs.
- **Strict CORS & Origin Checks**: Edge Functions validate `Origin` strictly against `APP_URL` and `ALLOWED_ORIGINS` (no wildcard `*.vercel.app` or `*` fallback). Set `ALLOW_LOCALHOST_ORIGINS="false"` in production.

---

## Verification Commands

```bash
npm run typecheck
npm run lint
npm test
npm run audit:prod
npm run build
```

For database security regression tests against an **isolated test database** (never production), run the SQL scripts in `supabase/tests/`.

---

## Licensing

License selection is pending maintainer approval. See [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md) for third-party dependency and asset notices.
