-- AppSumo Licensing v2 support.
-- Additive: Lemon Squeezy subscription fields and existing customer data remain unchanged.

create table public.appsumo_licenses (
  license_key uuid primary key,
  tier smallint not null check (tier between 1 and 3),
  entitlement_tier text not null check (entitlement_tier in ('starter', 'pro', 'elite')),
  status text not null check (status in ('inactive', 'active', 'deactivated')),
  user_id uuid references public.profiles(id) on delete set null,
  previous_license_key uuid,
  appsumo_created_at timestamptz not null,
  linked_at timestamptz,
  activated_at timestamptz,
  deactivated_at timestamptz,
  last_event_created_at_ms bigint not null,
  last_event_timestamp_ms bigint not null,
  last_event_type text not null,
  last_reason text,
  created_at timestamptz not null default statement_timestamp(),
  updated_at timestamptz not null default statement_timestamp()
);

create unique index appsumo_licenses_one_active_per_user
  on public.appsumo_licenses (user_id)
  where user_id is not null and status = 'active';
create index appsumo_licenses_status_user_idx on public.appsumo_licenses (status, user_id);

create table public.appsumo_license_events (
  event_hash text primary key check (event_hash ~ '^[0-9a-f]{64}$'),
  license_key uuid not null,
  previous_license_key uuid,
  event_type text not null check (event_type in ('purchase', 'activate', 'upgrade', 'downgrade', 'deactivate')),
  tier smallint not null check (tier between 1 and 3),
  event_timestamp_ms bigint not null,
  license_created_at_ms bigint not null,
  reason text,
  received_at timestamptz not null default statement_timestamp(),
  unique (license_key, event_type, license_created_at_ms)
);

create index appsumo_license_events_license_idx
  on public.appsumo_license_events (license_key, received_at desc);

create table public.appsumo_oauth_claims (
  claim_hash text primary key check (claim_hash ~ '^[0-9a-f]{64}$'),
  license_key uuid not null references public.appsumo_licenses(license_key),
  tier smallint not null check (tier between 1 and 3),
  expires_at timestamptz not null,
  claimed_at timestamptz,
  claimed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default statement_timestamp()
);

create index appsumo_oauth_claims_expiry_idx on public.appsumo_oauth_claims (expires_at);

alter table public.appsumo_licenses enable row level security;
alter table public.appsumo_license_events enable row level security;
alter table public.appsumo_oauth_claims enable row level security;
revoke all on public.appsumo_licenses, public.appsumo_license_events, public.appsumo_oauth_claims
  from public, anon, authenticated;
grant all on public.appsumo_licenses, public.appsumo_license_events, public.appsumo_oauth_claims
  to service_role;

create or replace function public.appsumo_tier_name(p_tier integer)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
  select case p_tier when 1 then 'starter' when 2 then 'pro' when 3 then 'elite' end
$$;

-- Applies one signed AppSumo webhook as an atomic, idempotent ledger update.
create or replace function public.apply_appsumo_license_event(
  p_event_hash text,
  p_license_key uuid,
  p_previous_license_key uuid,
  p_event_type text,
  p_tier integer,
  p_event_timestamp_ms bigint,
  p_license_created_at_ms bigint,
  p_reason text default null
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  affected_rows integer;
  inherited_user_id uuid;
  new_status text;
  tier_name text;
  created_time timestamptz;
begin
  if p_event_hash !~ '^[0-9a-f]{64}$'
    or p_event_type not in ('purchase', 'activate', 'upgrade', 'downgrade', 'deactivate')
    or (p_event_type in ('upgrade', 'downgrade') and p_previous_license_key is null)
    or p_tier not between 1 and 3
    or p_event_timestamp_ms <= 0
    or p_license_created_at_ms <= 0 then
    return 'invalid_event';
  end if;

  insert into public.appsumo_license_events (
    event_hash, license_key, previous_license_key, event_type, tier,
    event_timestamp_ms, license_created_at_ms, reason
  ) values (
    p_event_hash, p_license_key, p_previous_license_key, p_event_type, p_tier,
    p_event_timestamp_ms, p_license_created_at_ms, left(p_reason, 500)
  ) on conflict do nothing;
  get diagnostics affected_rows = row_count;
  if affected_rows = 0 then return 'duplicate'; end if;

  tier_name := public.appsumo_tier_name(p_tier);
  created_time := to_timestamp(
    case when p_license_created_at_ms > 9999999999
      then p_license_created_at_ms::numeric / 1000
      else p_license_created_at_ms::numeric end
  );
  new_status := case when p_event_type = 'purchase' then 'inactive'
                     when p_event_type = 'deactivate' then 'deactivated'
                     else 'active' end;

  if p_event_type in ('upgrade', 'downgrade') then
    select user_id into inherited_user_id
    from public.appsumo_licenses
    where license_key = p_previous_license_key
    for update;

    update public.appsumo_licenses
    set status = 'deactivated', deactivated_at = statement_timestamp(),
        last_event_created_at_ms = greatest(last_event_created_at_ms, p_license_created_at_ms),
        last_event_timestamp_ms = greatest(last_event_timestamp_ms, p_event_timestamp_ms),
        last_event_type = p_event_type, last_reason = left(p_reason, 500),
        updated_at = statement_timestamp()
    where license_key = p_previous_license_key;
  end if;

  insert into public.appsumo_licenses (
    license_key, tier, entitlement_tier, status, user_id, previous_license_key,
    appsumo_created_at, linked_at, activated_at, deactivated_at,
    last_event_created_at_ms, last_event_timestamp_ms, last_event_type, last_reason
  ) values (
    p_license_key, p_tier, tier_name, new_status, inherited_user_id, p_previous_license_key,
    created_time, case when inherited_user_id is null then null else statement_timestamp() end,
    case when new_status = 'active' then statement_timestamp() end,
    case when new_status = 'deactivated' then statement_timestamp() end,
    p_license_created_at_ms, p_event_timestamp_ms, p_event_type, left(p_reason, 500)
  )
  on conflict (license_key) do update set
    tier = excluded.tier,
    entitlement_tier = excluded.entitlement_tier,
    status = excluded.status,
    user_id = coalesce(public.appsumo_licenses.user_id, excluded.user_id),
    previous_license_key = coalesce(excluded.previous_license_key, public.appsumo_licenses.previous_license_key),
    activated_at = case when excluded.status = 'active'
      then coalesce(public.appsumo_licenses.activated_at, statement_timestamp())
      else public.appsumo_licenses.activated_at end,
    deactivated_at = case when excluded.status = 'deactivated'
      then statement_timestamp() else null end,
    last_event_created_at_ms = excluded.last_event_created_at_ms,
    last_event_timestamp_ms = excluded.last_event_timestamp_ms,
    last_event_type = excluded.last_event_type,
    last_reason = excluded.last_reason,
    updated_at = statement_timestamp()
  where public.appsumo_licenses.last_event_created_at_ms <= excluded.last_event_created_at_ms;

  return 'applied';
exception
  when unique_violation then
    raise exception 'appsumo_active_license_conflict' using errcode = 'unique_violation';
end;
$$;

create or replace function public.prepare_appsumo_oauth_claim(
  p_license_key uuid,
  p_tier integer,
  p_claim_hash text,
  p_expires_at timestamptz
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_tier not between 1 and 3 or p_claim_hash !~ '^[0-9a-f]{64}$'
    or p_expires_at <= statement_timestamp() then return 'invalid_claim'; end if;

  perform 1 from public.appsumo_licenses
  where license_key = p_license_key and tier = p_tier and status = 'active'
  for update;
  if not found then return 'license_not_active'; end if;

  delete from public.appsumo_oauth_claims
  where claimed_at is null and expires_at < statement_timestamp() - interval '1 day';
  insert into public.appsumo_oauth_claims (claim_hash, license_key, tier, expires_at)
  values (p_claim_hash, p_license_key, p_tier, p_expires_at);
  return 'created';
end;
$$;

create or replace function public.claim_appsumo_license(
  p_user_id uuid,
  p_claim_hash text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  claim_row public.appsumo_oauth_claims%rowtype;
  license_row public.appsumo_licenses%rowtype;
begin
  select * into claim_row from public.appsumo_oauth_claims
  where claim_hash = p_claim_hash for update;
  if not found then return jsonb_build_object('state', 'invalid'); end if;
  if claim_row.claimed_by = p_user_id then
    return jsonb_build_object('state', 'already_claimed', 'tier', public.appsumo_tier_name(claim_row.tier));
  end if;
  if claim_row.claimed_at is not null then return jsonb_build_object('state', 'claimed_by_another'); end if;
  if claim_row.expires_at <= statement_timestamp() then return jsonb_build_object('state', 'expired'); end if;

  select * into license_row from public.appsumo_licenses
  where license_key = claim_row.license_key for update;
  if not found or license_row.status <> 'active' or license_row.tier <> claim_row.tier then
    return jsonb_build_object('state', 'deactivated');
  end if;
  if license_row.user_id is not null and license_row.user_id <> p_user_id then
    return jsonb_build_object('state', 'claimed_by_another');
  end if;
  if exists (
    select 1 from public.appsumo_licenses
    where user_id = p_user_id and status = 'active' and license_key <> license_row.license_key
  ) then return jsonb_build_object('state', 'account_has_license'); end if;

  update public.appsumo_licenses
  set user_id = p_user_id, linked_at = coalesce(linked_at, statement_timestamp()),
      updated_at = statement_timestamp()
  where license_key = license_row.license_key;
  update public.appsumo_oauth_claims
  set claimed_by = p_user_id, claimed_at = statement_timestamp()
  where claim_hash = p_claim_hash;
  return jsonb_build_object('state', 'claimed', 'tier', license_row.entitlement_tier);
end;
$$;

-- Browser-safe entitlement summary. License keys never leave service-role surfaces.
create or replace function public.get_my_effective_entitlement()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  profile_row public.profiles%rowtype;
  appsumo_row public.appsumo_licenses%rowtype;
  subscription_rank integer := 0;
  appsumo_rank integer := 0;
  effective_rank integer := 0;
begin
  if auth.uid() is null then return jsonb_build_object('state', 'unauthorized'); end if;
  select * into profile_row from public.profiles where id = auth.uid();
  if not found then return jsonb_build_object('state', 'not_found'); end if;

  if lower(profile_row.subscription_status) in ('active', 'on_trial')
    or (lower(profile_row.subscription_status) in ('cancelled', 'canceled')
        and profile_row.current_period_end > statement_timestamp()) then
    subscription_rank := case lower(trim(replace(profile_row.subscription_tier, ' plan', '')))
      when 'starter' then 1 when 'pro' then 2 when 'elite' then 3 when 'studio' then 3 else 0 end;
  end if;

  select * into appsumo_row from public.appsumo_licenses
  where user_id = auth.uid() and status = 'active'
  order by tier desc limit 1;
  if found then appsumo_rank := appsumo_row.tier; end if;
  effective_rank := greatest(subscription_rank, appsumo_rank);

  return jsonb_build_object(
    'state', 'ok',
    'effective_tier', coalesce(public.appsumo_tier_name(effective_rank), 'free'),
    'access_source', case when effective_rank = 0 then 'none'
      when appsumo_rank >= subscription_rank and appsumo_rank > 0 then 'appsumo'
      else 'subscription' end,
    'appsumo_tier', case when appsumo_rank > 0 then appsumo_row.entitlement_tier end,
    'appsumo_status', case when appsumo_rank > 0 then appsumo_row.status end,
    'appsumo_linked_at', case when appsumo_rank > 0 then appsumo_row.linked_at end,
    'ai_resets_at', profile_row.ai_generations_reset_at + interval '1 month'
  );
end;
$$;

-- Recovery path for a missed refund webhook. Call only after the admin command
-- verifies the license is deactivated through AppSumo's Licensing API.
create or replace function public.reconcile_appsumo_deactivation(
  p_license_key uuid,
  p_reason text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.appsumo_licenses
  set status = 'deactivated', deactivated_at = statement_timestamp(),
      last_event_type = 'deactivate', last_reason = left(p_reason, 500),
      updated_at = statement_timestamp()
  where license_key = p_license_key;
  return found;
end;
$$;

-- Replace the two authoritative server-side plan gates with effective-tier checks.
create or replace function public.begin_ai_generation(p_user_id uuid, p_request_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  profile_row public.profiles%rowtype;
  request_row public.ai_generation_requests%rowtype;
  generation_limit integer := 0;
  subscription_limit integer := 0;
  appsumo_limit integer := 0;
  pending_count integer;
  stale_ttl interval := public.ai_generation_stale_interval();
begin
  select * into profile_row from public.profiles where id = p_user_id for update;
  if not found then return jsonb_build_object('state', 'not_found'); end if;

  update public.ai_generation_requests set response = null, updated_at = statement_timestamp()
  where user_id = p_user_id and status = 'succeeded' and response is not null
    and updated_at < statement_timestamp() - interval '24 hours';
  delete from public.ai_generation_requests where user_id = p_user_id and status <> 'pending'
    and updated_at < statement_timestamp() - interval '30 days';

  select * into request_row from public.ai_generation_requests
  where user_id = p_user_id and request_id = p_request_id;
  if found then
    if request_row.status = 'pending' and request_row.updated_at < statement_timestamp() - stale_ttl then
      update public.ai_generation_requests set status = 'failed', error_code = 'stale_reservation',
        updated_at = statement_timestamp()
      where user_id = p_user_id and request_id = p_request_id and status = 'pending';
      return jsonb_build_object('state', 'failed');
    end if;
    return jsonb_build_object('state', request_row.status, 'response', request_row.response);
  end if;

  if lower(profile_row.subscription_status) in ('active', 'on_trial')
    or (lower(profile_row.subscription_status) in ('cancelled', 'canceled')
        and profile_row.current_period_end > statement_timestamp()) then
    subscription_limit := case lower(trim(replace(profile_row.subscription_tier, ' plan', '')))
      when 'starter' then 20 when 'pro' then 75 when 'elite' then 200
      when 'studio' then 200 else 0 end;
  end if;
  select coalesce(max(case tier when 1 then 20 when 2 then 75 when 3 then 200 end), 0)
  into appsumo_limit from public.appsumo_licenses where user_id = p_user_id and status = 'active';
  generation_limit := greatest(subscription_limit, appsumo_limit);
  if generation_limit = 0 then return jsonb_build_object('state', 'not_entitled'); end if;

  if profile_row.ai_generations_reset_at <= statement_timestamp() - interval '1 month' then
    update public.profiles set ai_generations_used = 0,
      ai_generations_reset_at = statement_timestamp() where id = p_user_id;
    profile_row.ai_generations_used := 0;
  end if;
  update public.ai_generation_requests set status = 'failed', error_code = 'stale_reservation',
    updated_at = statement_timestamp()
  where user_id = p_user_id and status = 'pending'
    and updated_at < statement_timestamp() - stale_ttl;
  select count(*)::integer into pending_count from public.ai_generation_requests
  where user_id = p_user_id and status = 'pending';
  if profile_row.ai_generations_used + pending_count >= generation_limit then
    return jsonb_build_object('state', 'exhausted', 'limit', generation_limit);
  end if;
  insert into public.ai_generation_requests(request_id, user_id, status)
  values (p_request_id, p_user_id, 'pending');
  return jsonb_build_object('state', 'ready', 'limit', generation_limit);
end;
$$;

create or replace function public.enforce_client_plan_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  profile_row public.profiles%rowtype;
  subscription_limit integer := 0;
  appsumo_limit integer := 0;
  client_limit integer := 0;
  existing_count integer;
begin
  if lower(coalesce(new.metadata->>'status', 'active')) <> 'active' then return new; end if;
  select * into profile_row from public.profiles where id = new.coach_id for update;
  if not found then raise exception 'profile_not_found' using errcode = 'foreign_key_violation'; end if;

  if lower(profile_row.subscription_status) in ('active', 'on_trial')
    or (lower(profile_row.subscription_status) in ('cancelled', 'canceled')
        and profile_row.current_period_end > statement_timestamp()) then
    subscription_limit := case lower(trim(replace(profile_row.subscription_tier, ' plan', '')))
      when 'starter' then 20 when 'pro' then 50 when 'elite' then 100
      when 'studio' then 75 else 0 end;
  end if;
  select coalesce(max(case tier when 1 then 20 when 2 then 50 when 3 then 100 end), 0)
  into appsumo_limit from public.appsumo_licenses where user_id = new.coach_id and status = 'active';
  client_limit := greatest(subscription_limit, appsumo_limit);

  select count(*)::integer into existing_count from public.clients
  where coach_id = new.coach_id
    and lower(coalesce(metadata->>'status', 'active')) = 'active'
    and (tg_op = 'INSERT' or id <> new.id);
  if existing_count >= client_limit then
    raise exception 'client_limit_reached' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

revoke all on function public.appsumo_tier_name(integer) from public, anon, authenticated;
revoke all on function public.apply_appsumo_license_event(text, uuid, uuid, text, integer, bigint, bigint, text) from public, anon, authenticated;
revoke all on function public.prepare_appsumo_oauth_claim(uuid, integer, text, timestamptz) from public, anon, authenticated;
revoke all on function public.claim_appsumo_license(uuid, text) from public, anon, authenticated;
revoke all on function public.get_my_effective_entitlement() from public, anon, authenticated;
revoke all on function public.reconcile_appsumo_deactivation(uuid, text) from public, anon, authenticated;
grant execute on function public.appsumo_tier_name(integer) to service_role;
grant execute on function public.apply_appsumo_license_event(text, uuid, uuid, text, integer, bigint, bigint, text) to service_role;
grant execute on function public.prepare_appsumo_oauth_claim(uuid, integer, text, timestamptz) to service_role;
grant execute on function public.claim_appsumo_license(uuid, text) to service_role;
grant execute on function public.reconcile_appsumo_deactivation(uuid, text) to service_role;
grant execute on function public.get_my_effective_entitlement() to authenticated, service_role;
