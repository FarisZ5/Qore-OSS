# Qore billing deployment checklist

The final public catalog contains exactly three plans: Starter, Pro, and Elite. Studio is a legacy internal entitlement key only; it is not public, selectable, or purchasable. No Enterprise record or public plan is created.

## 1. Apply the database migration

Apply the timestamped files in `supabase/migrations`. They add billing metadata, the webhook idempotency store, the atomic AI request ledger, rate limits, one-trial reservation fields, canonical browser grants, and active-client enforcement. Existing tier keys and relationships are not renamed or deleted. The legacy `studio` cases remain only to avoid breaking an existing Studio subscription if one exists.

## 2. Configure six Lemon Squeezy test-mode variants

Create exactly six subscription variants whose prices match `src/config/billing.ts`:

| Plan | Monthly | Annual | Trial |
| --- | ---: | ---: | --- |
| Starter | $9.99 | $99.99 | 7 days on monthly only |
| Pro | $24.99 | $249.99 | None |
| Elite | $49.99 | $499.99 | None |

Starter monthly must collect a payment method and automatically convert at $9.99/month unless canceled. Starter annual, Pro, and Elite must not have trials. Do not create new Studio variants. Enterprise is not part of the catalog.

Set the six numeric variant IDs and other Edge Function secrets listed in `.env.example`. Variant IDs are server-only. Keep `LEMON_SQUEEZY_TEST_MODE=true` until every scenario below passes.

## 3. Configure the signed webhook

Point the Lemon Squeezy webhook at the deployed `lemon-squeezy-webhook` Edge Function and set the same signing secret as `LEMON_SQUEEZY_WEBHOOK_SECRET`. Subscribe at minimum to:

- `subscription_created`
- `subscription_updated`
- `subscription_cancelled`
- `subscription_resumed`
- `subscription_expired`
- `subscription_payment_failed`
- `subscription_payment_success`
- `subscription_payment_recovered`

The handler preserves access during a provider-reported canceled grace period, revokes it on expiration, records `past_due` on payment failure, and never maps an unknown variant to a paid tier. The existing legacy Studio variant mapping remains read-only compatibility for an already-related subscription.

## 4. Edge Function deployment

Deploy `create-checkout`, `update-subscription`, `cancel-subscription`, `resume-subscription`, `lemon-squeezy-webhook`, and `generate-workout` after changes. All require authenticated callers except the signed webhook. Keep test mode enabled until the full matrix below passes; deployment does not imply live-mode approval.

## 5. Required test-mode matrix

Do not switch to live mode or claim payment completion until evidence exists for every item:

- Starter monthly: $0 checkout, payment method required, exact first payment date visible, `on_trial` webhook, in-app trial warning, automatic conversion to active, 20 active clients, and 20 successful AI generations per monthly usage period.
- Trial cancellation: cancel during the seven days, preserve access only through the provider end date, and verify no charge.
- Trial reuse: the same customer/account receives a no-trial checkout after the first trial was used.
- Starter annual: $99.99 at checkout, no trial, correct interval and limits after webhook.
- Pro monthly/annual: $24.99/$249.99, no trial, 50 active clients, and 75 successful AI generations per monthly usage period.
- Elite monthly/annual: $49.99/$499.99, no trial, 100 active clients, and 200 successful AI generations per monthly usage period.
- Plan changes: provider shows and applies the mapped variant; the frontend does not simulate the result.
- Payment failure and recovery: `past_due` removes gated access and a later provider status restores it.
- Cancellation, resumption, renewal, and expiration: provider dates and access match exactly.
- Duplicate webhook delivery: the second delivery makes no second state transition.
- AI concurrency: requests at the last remaining credit cannot both succeed; failures do not consume credits; the same request UUID never consumes twice.
- Active-client limits: the 21st, 51st, and 101st active client insert or activation is rejected for Starter, Pro, and Elite respectively.
- PDF generation and re-export: neither changes the AI counter.
- Public surfaces and new checkout routing contain no Studio or Enterprise option.

Record test-mode checkout IDs, webhook event IDs, screenshots of amounts/dates, and resulting profile rows before approving live mode.
