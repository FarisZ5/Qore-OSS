-- AI generation recovery: centralized stale TTL, status lookup, atomicity hardening.
-- Additive migration. Does not drop or alter existing columns or constraints.
--
-- Response field lifecycle & retention policy (ai_generation_requests.response):
--   • Written ONLY by complete_ai_generation (security definer, service_role).
--   • Readable ONLY through check_ai_generation_status (security definer, service_role),
--     which enforces p_user_id = request owner. Browser roles have no direct table access.
--   • Contains the validated plan JSON. No provider secrets or API keys are stored.
--   • Retention: response bodies set to NULL after 24 hours (in begin_ai_generation).
--     Audit rows deleted after 30 days (in begin_ai_generation).
--     Stale pending requests expired after ai_generation_stale_interval() (90 s).

-- 1. Centralized stale-pending TTL.
-- All functions that clean or evaluate stale reservations reference this single
-- source instead of duplicating incompatible interval literals.
create or replace function public.ai_generation_stale_interval()
returns interval
language sql
immutable
parallel safe
as $$ select interval '90 seconds' $$;

-- 2. Updated begin_ai_generation: 15 min → centralized stale TTL.
create or replace function public.begin_ai_generation(p_user_id uuid, p_request_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  profile_row  public.profiles%rowtype;
  request_row  public.ai_generation_requests%rowtype;
  generation_limit integer;
  pending_count    integer;
  stale_ttl        interval := public.ai_generation_stale_interval();
begin
  select * into profile_row from public.profiles where id = p_user_id for update;
  if not found then return jsonb_build_object('state', 'not_found'); end if;

  -- Retention: clear response bodies after 24 h, delete rows after 30 d.
  update public.ai_generation_requests
  set response = null, updated_at = statement_timestamp()
  where user_id = p_user_id and status = 'succeeded' and response is not null
    and updated_at < statement_timestamp() - interval '24 hours';
  delete from public.ai_generation_requests
  where user_id = p_user_id and status <> 'pending'
    and updated_at < statement_timestamp() - interval '30 days';

  -- Lookup the specific request.
  select * into request_row from public.ai_generation_requests
  where user_id = p_user_id and request_id = p_request_id;
  if found then
    -- Auto-expire stale pending.
    if request_row.status = 'pending'
       and request_row.updated_at < statement_timestamp() - stale_ttl then
      update public.ai_generation_requests
      set status = 'failed', error_code = 'stale_reservation', updated_at = statement_timestamp()
      where user_id = p_user_id and request_id = p_request_id and status = 'pending';
      return jsonb_build_object('state', 'failed');
    end if;
    return jsonb_build_object('state', request_row.status, 'response', request_row.response);
  end if;

  -- Entitlement check.
  generation_limit := case lower(trim(replace(profile_row.subscription_tier, ' plan', '')))
    when 'starter' then 20 when 'pro' then 75 when 'elite' then 200
    when 'studio' then 200 else 0 end;
  if not (
    lower(profile_row.subscription_status) in ('active', 'on_trial')
    or (lower(profile_row.subscription_status) in ('cancelled', 'canceled')
        and profile_row.current_period_end > statement_timestamp())
  ) or generation_limit = 0 then
    return jsonb_build_object('state', 'not_entitled');
  end if;

  -- Monthly reset.
  if profile_row.ai_generations_reset_at <= statement_timestamp() - interval '1 month' then
    update public.profiles set ai_generations_used = 0,
      ai_generations_reset_at = statement_timestamp() where id = p_user_id;
    profile_row.ai_generations_used := 0;
  end if;

  -- Bulk-clean stale pending using centralized TTL.
  update public.ai_generation_requests
  set status = 'failed', error_code = 'stale_reservation', updated_at = statement_timestamp()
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

-- 3. Secure status lookup for client recovery.
-- Returns stable codes: generation_pending, generation_succeeded,
-- generation_failed, generation_expired, generation_not_found.
-- Atomically expires stale pending requests on read.
-- Response data is included only for succeeded requests whose response body
-- has not yet been cleaned by the 24 h retention policy.
create or replace function public.check_ai_generation_status(p_user_id uuid, p_request_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  request_row public.ai_generation_requests%rowtype;
  stale_ttl   interval := public.ai_generation_stale_interval();
begin
  select * into request_row
  from public.ai_generation_requests
  where user_id = p_user_id and request_id = p_request_id
  for update;

  if not found then
    return jsonb_build_object('code', 'generation_not_found');
  end if;

  -- Stale pending → atomically expire.
  if request_row.status = 'pending'
     and request_row.updated_at < statement_timestamp() - stale_ttl then
    update public.ai_generation_requests
    set status = 'failed', error_code = 'stale_reservation', updated_at = statement_timestamp()
    where user_id = p_user_id and request_id = p_request_id and status = 'pending';
    return jsonb_build_object('code', 'generation_expired');
  end if;

  if request_row.status = 'pending' then
    return jsonb_build_object('code', 'generation_pending');
  end if;

  if request_row.status = 'succeeded' then
    return jsonb_build_object('code', 'generation_succeeded', 'response', request_row.response);
  end if;

  -- status = 'failed': distinguish stale from provider failure.
  if request_row.error_code = 'stale_reservation' then
    return jsonb_build_object('code', 'generation_expired');
  end if;

  return jsonb_build_object('code', 'generation_failed');
end;
$$;

-- 4. Hardened fail_ai_generation: explicit row lock for consistency with
-- complete_ai_generation. The WHERE status = 'pending' clause already prevents
-- overwriting a succeeded request, but the FOR UPDATE serializes concurrent
-- complete/fail races deterministically.
create or replace function public.fail_ai_generation(
  p_user_id uuid,
  p_request_id uuid,
  p_error_code text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_status text;
begin
  select status into current_status
  from public.ai_generation_requests
  where user_id = p_user_id and request_id = p_request_id
  for update;

  if not found or current_status <> 'pending' then
    return; -- Already terminal or non-existent; no-op.
  end if;

  update public.ai_generation_requests
  set status = 'failed',
      error_code = left(coalesce(p_error_code, 'unknown'), 80),
      updated_at = statement_timestamp()
  where user_id = p_user_id and request_id = p_request_id and status = 'pending';
end;
$$;

-- 5. Permissions: service_role only for all privileged functions.
revoke all on function public.ai_generation_stale_interval() from public, anon, authenticated;
grant execute on function public.ai_generation_stale_interval() to service_role;

revoke all on function public.begin_ai_generation(uuid, uuid) from public, anon, authenticated;
grant execute on function public.begin_ai_generation(uuid, uuid) to service_role;

revoke all on function public.check_ai_generation_status(uuid, uuid) from public, anon, authenticated;
grant execute on function public.check_ai_generation_status(uuid, uuid) to service_role;

revoke all on function public.fail_ai_generation(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.fail_ai_generation(uuid, uuid, text) to service_role;

revoke all on function public.check_edge_rate_limit(text, text, integer, integer) from public, anon, authenticated;
grant execute on function public.check_edge_rate_limit(text, text, integer, integer) to service_role;
