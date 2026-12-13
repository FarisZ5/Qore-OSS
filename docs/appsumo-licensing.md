# AppSumo Licensing setup

QORE uses AppSumo Licensing v2. It does not accept uploaded redemption-code inventories and does not implement code stacking.

## Partner Portal configuration

1. Ask AppSumo Launch Operations to change the draft redemption mode from **Code to redeem** to **Licensing**. If the product row does not expose API settings, Licensing is not enabled yet and the integration cannot go live.
2. Configure the lifetime plans in this exact order:
   - Tier 1 — Starter — $49 — 20 active clients — 20 AI workout generations per month.
   - Tier 2 — Pro — $125 — 50 active clients — 75 AI workout generations per month.
   - Tier 3 — Elite — $249 — 100 active clients — 200 AI workout generations per month.
3. Set the OAuth Redirect URL to `https://<project-ref>.supabase.co/functions/v1/appsumo-oauth`.
4. Set the Webhook URL to `https://<project-ref>.supabase.co/functions/v1/appsumo-webhook`.
5. Validate the empty OAuth `GET` and AppSumo's signed test webhook requests. Test payloads receive success responses but are never stored or granted.
6. Submit the settings, then copy the generated OAuth `client_id`, OAuth `client_secret`, and the separate Licensing API key. Request developer credits from Launch Operations for live-flow testing.

The OAuth Redirect URL sent during token exchange must exactly match the value saved in AppSumo. Updating either URL after launch requires Launch Operations to invalidate and reopen the settings.

## Supabase secrets

Set these as Edge Function secrets; never prefix them with `VITE_` or put real values in Git:

```text
APPSUMO_CLIENT_ID
APPSUMO_CLIENT_SECRET
APPSUMO_API_KEY
APPSUMO_REDIRECT_URI=https://<project-ref>.supabase.co/functions/v1/appsumo-oauth
APP_URL=https://YOUR_DOMAIN.example
```

The Edge runtime also supplies `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`. Deploy `appsumo-oauth` and `appsumo-webhook` with JWT gateway verification disabled as declared in `supabase/config.toml`; both endpoints perform their own appropriate authorization. The webhook requires AppSumo's HMAC-SHA256 signature. The claim action requires a valid QORE user JWT.

## Migration and lifecycle

Apply `supabase/migrations/20260907120000_appsumo_licensing.sql` in local or staging first. It adds isolated license, event, and short-lived OAuth-claim tables plus atomic RPCs. It does not change Lemon Squeezy identifiers, subscription state, recurring charges, customers, clients, or workouts.

- `purchase` records an inactive license.
- `activate` makes the verified AppSumo license eligible to link through OAuth.
- `upgrade` and `downgrade` atomically deactivate the previous license key, create the new AppSumo-provided key/tier, and preserve the linked QORE user.
- `deactivate` removes only AppSumo access. Any valid Lemon Squeezy subscription remains untouched.
- Reactivation is supported by a later signed `activate` event.

The effective QORE tier is the higher of valid Lemon Squeezy access and active AppSumo access. Allowances are not added together. AI usage resets every month through the existing server-side rolling reset, without requiring a payment event.

## Support and refund reconciliation

AppSumo manages activation, tier changes, and refunds. Do not manually invent lifecycle events. Signed `deactivate` webhooks automatically revoke refunded lifetime access.

Support staff with server-secret access can look up a license:

```powershell
npm run appsumo:admin -- lookup <license-key>
```

If a refund webhook was missed, reconcile it only after the command verifies AppSumo already reports the license as `deactivated`:

```powershell
npm run appsumo:admin -- reconcile-refund <license-key>
```

The command requires `SUPABASE_SERVICE_ROLE_KEY`, `APPSUMO_API_KEY`, and `SUPABASE_URL` (or `VITE_SUPABASE_URL`) in `.env.local` or the file selected by `QORE_ENV_FILE`. It prints only the final eight license-key characters and never changes Lemon Squeezy billing.

## Official references

- [Licensing setup and API credentials](https://docs.licensing.appsumo.com/licensing/licensing__connect.html)
- [OAuth activation flow](https://docs.licensing.appsumo.com/licensing/licensing__getting_started.html)
- [Webhook setup](https://docs.licensing.appsumo.com/webhook/webhook__connect.html)
- [Webhook signature verification](https://docs.licensing.appsumo.com/webhook/webhook__security.html)
- [Upgrade, downgrade, and deactivation behavior](https://docs.licensing.appsumo.com/faq/faq__webhooks.html)
