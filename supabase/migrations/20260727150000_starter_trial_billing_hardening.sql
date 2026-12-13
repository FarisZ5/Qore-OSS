-- Starter Monthly trial and billing-webhook hardening.
-- Additive and non-destructive: existing profile and subscription values are preserved.

alter table public.profiles
  add column if not exists ai_generations_used integer not null default 0 check (ai_generations_used >= 0),
  add column if not exists ai_generations_reset_at timestamptz not null default now(),
  add column if not exists trial_used_at timestamptz,
  add column if not exists trial_ends_at timestamptz,
  add column if not exists trial_checkout_reserved_at timestamptz,
  add column if not exists trial_checkout_reservation_expires_at timestamptz,
  add column if not exists subscription_variant_id bigint,
  add column if not exists billing_interval text check (billing_interval in ('monthly', 'annual')),
  add column if not exists subscription_renews_at timestamptz,
  add column if not exists billing_event_updated_at timestamptz,
  add column if not exists billing_payment_event_created_at timestamptz;

-- RLS limits which rows a user can reach, but the existing table-wide grants
-- still let that user write every column on their own row. Keep profile display
-- name edits available while making all billing and trial fields server-owned.
revoke insert, update on table public.profiles from authenticated;
grant update (full_name) on table public.profiles to authenticated;
drop policy if exists "Users can insert own profile" on public.profiles;

-- If an older manual script created reservations without an explicit expiry,
-- give those reservations the same 30-minute lifetime used by checkout.
update public.profiles
set trial_checkout_reservation_expires_at = trial_checkout_reserved_at + interval '30 minutes'
where trial_checkout_reserved_at is not null
  and trial_checkout_reservation_expires_at is null;

create unique index if not exists profiles_lemon_squeezy_subscription_id_key
  on public.profiles (lemon_squeezy_subscription_id)
  where lemon_squeezy_subscription_id is not null;

create unique index if not exists profiles_lemon_squeezy_customer_id_key
  on public.profiles (lemon_squeezy_customer_id)
  where lemon_squeezy_customer_id is not null;

create table if not exists public.billing_webhook_events (
  event_hash text primary key,
  event_name text not null,
  status text not null default 'processing' check (status in ('processing', 'completed')),
  created_at timestamptz not null default now(),
  processed_at timestamptz
);

alter table public.billing_webhook_events enable row level security;
revoke all on table public.billing_webhook_events from public, anon, authenticated;
grant select, insert, update, delete on table public.billing_webhook_events to service_role;

create or replace function public.reserve_starter_trial(p_user_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  affected_rows bigint := 0;
begin
  -- This single conditional UPDATE is concurrency-safe. PostgreSQL rechecks the
  -- predicate after a concurrent updater releases the row lock, so only one
  -- parallel request can change the row and return true.
  update public.profiles
  set trial_checkout_reserved_at = statement_timestamp(),
      trial_checkout_reservation_expires_at = statement_timestamp() + interval '30 minutes'
  where id = p_user_id
    and trial_used_at is null
    and (
      trial_checkout_reserved_at is null
      or trial_checkout_reservation_expires_at is null
      or trial_checkout_reservation_expires_at <= statement_timestamp()
    );

  get diagnostics affected_rows = row_count;
  return affected_rows = 1;
end;
$$;

create or replace function public.release_starter_trial_reservation(p_user_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  affected_rows bigint := 0;
begin
  update public.profiles
  set trial_checkout_reserved_at = null,
      trial_checkout_reservation_expires_at = null
  where id = p_user_id
    and trial_used_at is null
    and trial_checkout_reserved_at is not null;

  get diagnostics affected_rows = row_count;
  return affected_rows = 1;
end;
$$;

-- Apply a complete Lemon Squeezy subscription snapshot while holding the profile
-- row lock. Trial consumption is monotonic and deliberately processed even when
-- the subscription snapshot itself is stale.
create or replace function public.apply_lemon_squeezy_subscription_event(
  p_user_id uuid,
  p_event jsonb
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  profile_row public.profiles%rowtype;
  event_subscription_id text := nullif(p_event ->> 'subscription_id', '');
  event_customer_id text := nullif(p_event ->> 'customer_id', '');
  event_tier text := nullif(p_event ->> 'tier', '');
  event_interval text := nullif(p_event ->> 'interval', '');
  event_status text := nullif(p_event ->> 'status', '');
  event_updated_at timestamptz;
  event_current_period_end timestamptz;
  event_renews_at timestamptz;
  event_trial_ends_at timestamptz;
  event_portal_url text := nullif(p_event ->> 'portal_url', '');
  event_variant_id bigint;
  event_is_trial boolean := coalesce((p_event ->> 'is_trial')::boolean, false);
  event_reset_usage boolean := coalesce((p_event ->> 'reset_usage')::boolean, false);
  event_is_expired boolean := coalesce((p_event ->> 'is_expired')::boolean, false);
begin
  if event_subscription_id is null
    or event_tier not in ('starter', 'pro', 'elite', 'studio')
    or event_interval not in ('monthly', 'annual')
    or event_status is null
    or nullif(p_event ->> 'updated_at', '') is null
    or nullif(p_event ->> 'variant_id', '') is null then
    return 'invalid_event';
  end if;

  event_updated_at := (p_event ->> 'updated_at')::timestamptz;
  event_variant_id := (p_event ->> 'variant_id')::bigint;
  event_current_period_end := nullif(p_event ->> 'current_period_end', '')::timestamptz;
  event_renews_at := nullif(p_event ->> 'renews_at', '')::timestamptz;
  event_trial_ends_at := nullif(p_event ->> 'trial_ends_at', '')::timestamptz;

  select * into profile_row
  from public.profiles
  where id = p_user_id
  for update;

  if not found then
    return 'not_found';
  end if;

  -- A verified Starter Monthly subscription that is actually on trial consumes
  -- the entitlement permanently. coalesce makes replay idempotent.
  if event_is_trial
    and event_tier = 'starter'
    and event_interval = 'monthly'
    and event_status = 'on_trial'
    and event_trial_ends_at is not null then
    update public.profiles
    set trial_used_at = coalesce(trial_used_at, event_updated_at),
        trial_checkout_reserved_at = null,
        trial_checkout_reservation_expires_at = null
    where id = p_user_id;
  end if;

  -- Never let an event for an older subscription replace a newer active one.
  if profile_row.lemon_squeezy_subscription_id is not null
    and profile_row.lemon_squeezy_subscription_id <> event_subscription_id
    and profile_row.subscription_status <> 'expired' then
    return 'subscription_mismatch';
  end if;

  if profile_row.lemon_squeezy_subscription_id = event_subscription_id
    and profile_row.billing_event_updated_at is not null
    and profile_row.billing_event_updated_at > event_updated_at then
    return 'stale';
  end if;

  update public.profiles
  set subscription_tier = case when event_is_expired then 'free' else event_tier end,
      subscription_status = event_status,
      current_period_end = case when event_is_expired then null else event_current_period_end end,
      subscription_renews_at = case when event_is_expired then null else event_renews_at end,
      subscription_variant_id = event_variant_id,
      billing_interval = event_interval,
      trial_ends_at = case when event_is_expired then null else event_trial_ends_at end,
      lemon_squeezy_customer_id = coalesce(event_customer_id, lemon_squeezy_customer_id),
      lemon_squeezy_subscription_id = event_subscription_id,
      customer_portal_url = coalesce(event_portal_url, customer_portal_url),
      billing_event_updated_at = event_updated_at,
      ai_generations_used = case when event_reset_usage then 0 else ai_generations_used end,
      ai_generations_reset_at = case when event_reset_usage then statement_timestamp() else ai_generations_reset_at end
  where id = p_user_id;

  return 'applied';
end;
$$;

-- Payment events update only payment state and usage counters. Subscription
-- identity and event time checks prevent late invoices from corrupting a newer
-- subscription.
create or replace function public.apply_lemon_squeezy_payment_event(
  p_user_id uuid,
  p_subscription_id text,
  p_event_created_at timestamptz,
  p_action text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  profile_row public.profiles%rowtype;
begin
  if p_subscription_id is null
    or p_event_created_at is null
    or p_action not in ('failed', 'recovered', 'renewal_succeeded') then
    return 'invalid_event';
  end if;

  select * into profile_row
  from public.profiles
  where id = p_user_id
  for update;

  if not found then return 'not_found'; end if;
  if profile_row.lemon_squeezy_subscription_id <> p_subscription_id then return 'subscription_mismatch'; end if;
  if profile_row.billing_payment_event_created_at is not null
    and profile_row.billing_payment_event_created_at > p_event_created_at then
    return 'stale';
  end if;

  update public.profiles
  set subscription_status = case
        when p_action = 'failed' and subscription_status in ('active', 'on_trial', 'past_due', 'unpaid', 'incomplete') then 'past_due'
        when p_action in ('recovered', 'renewal_succeeded') and subscription_status in ('past_due', 'unpaid') then 'active'
        else subscription_status
      end,
      ai_generations_used = case
        when p_action = 'renewal_succeeded' and billing_interval = 'monthly' and subscription_status <> 'cancelled' then 0
        else ai_generations_used
      end,
      ai_generations_reset_at = case
        when p_action = 'renewal_succeeded' and billing_interval = 'monthly' and subscription_status <> 'cancelled' then statement_timestamp()
        else ai_generations_reset_at
      end,
      billing_payment_event_created_at = p_event_created_at
  where id = p_user_id;

  return 'applied';
end;
$$;

revoke all on function public.reserve_starter_trial(uuid) from public, anon, authenticated;
revoke all on function public.release_starter_trial_reservation(uuid) from public, anon, authenticated;
revoke all on function public.apply_lemon_squeezy_subscription_event(uuid, jsonb) from public, anon, authenticated;
revoke all on function public.apply_lemon_squeezy_payment_event(uuid, text, timestamptz, text) from public, anon, authenticated;

grant execute on function public.reserve_starter_trial(uuid) to service_role;
grant execute on function public.release_starter_trial_reservation(uuid) to service_role;
grant execute on function public.apply_lemon_squeezy_subscription_event(uuid, jsonb) to service_role;
grant execute on function public.apply_lemon_squeezy_payment_event(uuid, text, timestamptz, text) to service_role;
