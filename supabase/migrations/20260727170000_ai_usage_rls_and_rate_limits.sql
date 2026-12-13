-- Production hardening for AI usage, browser grants, RLS, and Edge rate limits.

alter table public.profiles
  alter column subscription_status set default 'inactive';

update public.profiles
set subscription_status = 'inactive'
where subscription_tier = 'free'
  and lemon_squeezy_subscription_id is null
  and subscription_status = 'active';

alter table public.profiles
  drop constraint if exists profiles_subscription_tier_check,
  add constraint profiles_subscription_tier_check
    check (subscription_tier in ('free', 'starter', 'pro', 'elite', 'studio')) not valid,
  drop constraint if exists profiles_subscription_status_check,
  add constraint profiles_subscription_status_check
    check (subscription_status in (
      'inactive', 'on_trial', 'active', 'cancelled', 'expired',
      'past_due', 'unpaid', 'paused', 'incomplete'
    )) not valid;

create table if not exists public.ai_generation_requests (
  request_id uuid not null,
  user_id uuid not null references public.profiles(id) on delete cascade,
  status text not null check (status in ('pending', 'succeeded', 'failed')),
  response jsonb,
  error_code text,
  created_at timestamptz not null default statement_timestamp(),
  updated_at timestamptz not null default statement_timestamp(),
  primary key (user_id, request_id),
  constraint ai_generation_response_size_check
    check (response is null or pg_column_size(response) <= 262144)
);

create index if not exists ai_generation_requests_user_status_idx
  on public.ai_generation_requests (user_id, status, created_at);
create index if not exists ai_generation_requests_updated_at_idx
  on public.ai_generation_requests (updated_at);
alter table public.ai_generation_requests enable row level security;
revoke all on public.ai_generation_requests from public, anon, authenticated;
grant all on public.ai_generation_requests to service_role;

create or replace function public.begin_ai_generation(p_user_id uuid, p_request_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  profile_row public.profiles%rowtype;
  request_row public.ai_generation_requests%rowtype;
  generation_limit integer;
  pending_count integer;
begin
  select * into profile_row
  from public.profiles
  where id = p_user_id
  for update;
  if not found then
    return jsonb_build_object('state', 'not_found');
  end if;

  select * into request_row
  from public.ai_generation_requests
  where user_id = p_user_id and request_id = p_request_id;
  if found then
    if request_row.status = 'pending'
       and request_row.updated_at < statement_timestamp() - interval '15 minutes' then
      update public.ai_generation_requests
      set status = 'failed', error_code = 'stale_reservation', updated_at = statement_timestamp()
      where user_id = p_user_id and request_id = p_request_id and status = 'pending';
      return jsonb_build_object('state', 'failed');
    end if;
    return jsonb_build_object(
      'state', request_row.status,
      'response', request_row.response
    );
  end if;

  generation_limit := case lower(trim(replace(profile_row.subscription_tier, ' plan', '')))
    when 'starter' then 20
    when 'pro' then 75
    when 'elite' then 200
    when 'studio' then 200
    else 0
  end;

  if not (
    lower(profile_row.subscription_status) in ('active', 'on_trial')
    or (
      lower(profile_row.subscription_status) in ('cancelled', 'canceled')
      and profile_row.current_period_end > statement_timestamp()
    )
  ) or generation_limit = 0 then
    return jsonb_build_object('state', 'not_entitled');
  end if;

  if profile_row.ai_generations_reset_at <= statement_timestamp() - interval '1 month' then
    update public.profiles
    set ai_generations_used = 0,
        ai_generations_reset_at = statement_timestamp()
    where id = p_user_id;
    profile_row.ai_generations_used := 0;
  end if;

  update public.ai_generation_requests
  set status = 'failed', error_code = 'stale_reservation', updated_at = statement_timestamp()
  where user_id = p_user_id
    and status = 'pending'
    and updated_at < statement_timestamp() - interval '15 minutes';

  select count(*)::integer into pending_count
  from public.ai_generation_requests
  where user_id = p_user_id and status = 'pending';

  if profile_row.ai_generations_used + pending_count >= generation_limit then
    return jsonb_build_object('state', 'exhausted', 'limit', generation_limit);
  end if;

  insert into public.ai_generation_requests (request_id, user_id, status)
  values (p_request_id, p_user_id, 'pending');
  return jsonb_build_object('state', 'ready', 'limit', generation_limit);
end;
$$;

create or replace function public.complete_ai_generation(
  p_user_id uuid,
  p_request_id uuid,
  p_response jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  request_row public.ai_generation_requests%rowtype;
begin
  if p_response is null or pg_column_size(p_response) > 262144 then
    return jsonb_build_object('state', 'invalid_response');
  end if;

  perform 1 from public.profiles where id = p_user_id for update;
  if not found then
    return jsonb_build_object('state', 'not_found');
  end if;

  select * into request_row
  from public.ai_generation_requests
  where user_id = p_user_id and request_id = p_request_id
  for update;
  if not found then
    return jsonb_build_object('state', 'not_found');
  end if;
  if request_row.status = 'succeeded' then
    return jsonb_build_object('state', 'succeeded', 'response', request_row.response);
  end if;
  if request_row.status <> 'pending' then
    return jsonb_build_object('state', request_row.status);
  end if;

  update public.ai_generation_requests
  set status = 'succeeded', response = p_response, error_code = null,
      updated_at = statement_timestamp()
  where user_id = p_user_id and request_id = p_request_id;

  update public.profiles
  set ai_generations_used = ai_generations_used + 1
  where id = p_user_id;

  return jsonb_build_object('state', 'succeeded', 'response', p_response);
end;
$$;

create or replace function public.fail_ai_generation(
  p_user_id uuid,
  p_request_id uuid,
  p_error_code text
)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.ai_generation_requests
  set status = 'failed', error_code = left(coalesce(p_error_code, 'unknown'), 80),
      updated_at = statement_timestamp()
  where user_id = p_user_id and request_id = p_request_id and status = 'pending'
$$;

create table if not exists public.edge_rate_limits (
  scope text not null,
  key_hash text not null,
  bucket_start timestamptz not null,
  request_count integer not null default 1 check (request_count > 0),
  updated_at timestamptz not null default statement_timestamp(),
  primary key (scope, key_hash, bucket_start),
  check (length(scope) between 1 and 80),
  check (key_hash ~ '^[0-9a-f]{64}$')
);
create index if not exists edge_rate_limits_updated_at_idx
  on public.edge_rate_limits (updated_at);
alter table public.edge_rate_limits enable row level security;
revoke all on public.edge_rate_limits from public, anon, authenticated;
grant all on public.edge_rate_limits to service_role;

create or replace function public.check_edge_rate_limit(
  p_scope text,
  p_key_hash text,
  p_limit integer,
  p_window_seconds integer
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_count integer;
  current_bucket timestamptz;
begin
  if p_scope is null or length(p_scope) not between 1 and 80
     or p_key_hash !~ '^[0-9a-f]{64}$'
     or p_limit not between 1 and 10000
     or p_window_seconds not between 10 and 86400 then
    return false;
  end if;

  current_bucket := to_timestamp(
    floor(extract(epoch from statement_timestamp()) / p_window_seconds) * p_window_seconds
  );

  insert into public.edge_rate_limits(scope, key_hash, bucket_start)
  values (p_scope, p_key_hash, current_bucket)
  on conflict (scope, key_hash, bucket_start) do update
  set request_count = public.edge_rate_limits.request_count + 1,
      updated_at = statement_timestamp()
  returning request_count into current_count;

  return current_count <= p_limit;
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
  client_limit integer;
  existing_count integer;
begin
  if lower(coalesce(new.metadata->>'status', 'active')) <> 'active' then
    return new;
  end if;

  select * into profile_row
  from public.profiles
  where id = new.coach_id
  for update;
  if not found then
    raise exception 'profile_not_found' using errcode = 'foreign_key_violation';
  end if;

  client_limit := case lower(trim(replace(profile_row.subscription_tier, ' plan', '')))
    when 'starter' then 20
    when 'pro' then 50
    when 'elite' then 100
    when 'studio' then 75
    else 0
  end;
  if not (
    lower(profile_row.subscription_status) in ('active', 'on_trial')
    or (
      lower(profile_row.subscription_status) in ('cancelled', 'canceled')
      and profile_row.current_period_end > statement_timestamp()
    )
  ) then
    client_limit := 0;
  end if;

  select count(*)::integer into existing_count
  from public.clients
  where coach_id = new.coach_id
    and lower(coalesce(metadata->>'status', 'active')) = 'active'
    and (tg_op = 'INSERT' or id <> new.id);
  if existing_count >= client_limit then
    raise exception 'client_limit_reached' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

drop trigger if exists enforce_client_plan_limit_trigger on public.clients;
create trigger enforce_client_plan_limit_trigger
before insert or update of coach_id, metadata on public.clients
for each row execute function public.enforce_client_plan_limit();

create index if not exists clients_coach_created_idx
  on public.clients (coach_id, created_at desc);
create index if not exists billing_webhook_events_created_at_idx
  on public.billing_webhook_events (created_at);

-- Canonical browser grants and policies. Browser roles never receive maintenance
-- privileges such as TRUNCATE, TRIGGER, or REFERENCES on application tables.
revoke all on public.clients, public.exercises, public.profiles,
  public.workout_plans, public.billing_webhook_events from anon, authenticated;
grant select on public.exercises to anon, authenticated;
grant select, insert, update, delete on public.clients to authenticated;
grant select on public.profiles to authenticated;
grant update(full_name) on public.profiles to authenticated;
grant select, insert, update, delete on public.workout_plans to authenticated;

do $$
declare policy_row record;
begin
  for policy_row in
    select policyname from pg_policies
    where schemaname = 'public' and tablename = 'exercises'
  loop
    execute format('drop policy %I on public.exercises', policy_row.policyname);
  end loop;
end $$;
create policy exercises_are_publicly_readable
  on public.exercises for select to anon, authenticated using (true);

drop policy if exists "Users can update own workout plans" on public.workout_plans;
create policy "Users can update own workout plans"
  on public.workout_plans for update to authenticated
  using ((select auth.uid()) = coach_id)
  with check ((select auth.uid()) = coach_id);

revoke all on function public.begin_ai_generation(uuid, uuid) from public, anon, authenticated;
revoke all on function public.complete_ai_generation(uuid, uuid, jsonb) from public, anon, authenticated;
revoke all on function public.fail_ai_generation(uuid, uuid, text) from public, anon, authenticated;
revoke all on function public.check_edge_rate_limit(text, text, integer, integer) from public, anon, authenticated;
revoke all on function public.enforce_client_plan_limit() from public, anon, authenticated;
grant execute on function public.begin_ai_generation(uuid, uuid) to service_role;
grant execute on function public.complete_ai_generation(uuid, uuid, jsonb) to service_role;
grant execute on function public.fail_ai_generation(uuid, uuid, text) to service_role;
grant execute on function public.check_edge_rate_limit(text, text, integer, integer) to service_role;

do $$
begin
  if to_regprocedure('public.handle_new_user()') is not null then
    execute 'revoke all on function public.handle_new_user() from public, anon, authenticated';
  end if;
  if to_regprocedure('public.rls_auto_enable()') is not null then
    execute 'revoke all on function public.rls_auto_enable() from public, anon, authenticated';
  end if;
end $$;
