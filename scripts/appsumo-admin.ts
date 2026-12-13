import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';
import { APPSUMO_API_BASE_URL } from '../supabase/functions/_shared/appsumo.ts';

config({ path: process.env.QORE_ENV_FILE || '.env.local' });

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const [action, licenseKey] = process.argv.slice(2);
if (!['lookup', 'reconcile-refund'].includes(action) || !uuidPattern.test(licenseKey ?? '')) {
  console.error('Usage: npm run appsumo:admin -- <lookup|reconcile-refund> <license-key>');
  process.exit(2);
}

const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const apiKey = process.env.APPSUMO_API_KEY || '';
if (!supabaseUrl || !serviceRoleKey || !apiKey) {
  console.error('Missing SUPABASE_URL (or VITE_SUPABASE_URL), SUPABASE_SERVICE_ROLE_KEY, or APPSUMO_API_KEY.');
  process.exit(2);
}

const response = await fetch(`${APPSUMO_API_BASE_URL}/licenses/${encodeURIComponent(licenseKey)}`, {
  headers: { Accept: 'application/json', 'X-AppSumo-Licensing-Key': apiKey },
});
if (!response.ok) {
  console.error(`AppSumo license lookup failed with HTTP ${response.status}.`);
  process.exit(1);
}
const authoritative = await response.json() as Record<string, unknown>;
if (authoritative.license_key !== licenseKey) {
  console.error('AppSumo returned a mismatched license record.');
  process.exit(1);
}

const admin = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false } });
if (action === 'lookup') {
  const { data, error } = await admin
    .from('appsumo_licenses')
    .select('tier, entitlement_tier, status, user_id, appsumo_created_at, linked_at, activated_at, deactivated_at, updated_at')
    .eq('license_key', licenseKey)
    .maybeSingle();
  if (error) {
    console.error(`Local license lookup failed (${error.code}).`);
    process.exit(1);
  }
  console.log(JSON.stringify({
    license: `…${licenseKey.slice(-8)}`,
    appsumo: { status: authoritative.status, tier: authoritative.tier },
    qore: data ?? null,
  }, null, 2));
  process.exit(0);
}

if (authoritative.status !== 'deactivated') {
  console.error(`Refusing to revoke: AppSumo reports status "${String(authoritative.status)}", not "deactivated".`);
  process.exit(1);
}
const { data, error } = await admin.rpc('reconcile_appsumo_deactivation', {
  p_license_key: licenseKey,
  p_reason: 'Confirmed deactivated through AppSumo Licensing API by administrator',
});
if (error || data !== true) {
  console.error(`Refund reconciliation failed (${error?.code ?? 'license_not_found'}).`);
  process.exit(1);
}
console.log(`Reconciled refunded AppSumo license …${licenseKey.slice(-8)}. Other billing access was not changed.`);
