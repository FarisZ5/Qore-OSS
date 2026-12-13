-- Bounded retention for operational idempotency and throttling records.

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
  select * into profile_row from public.profiles where id = p_user_id for update;
  if not found then return jsonb_build_object('state', 'not_found'); end if;

  -- Successful response bodies are short-lived retry material, not permanent
  -- workout storage. Audit/idempotency rows are retained for 30 days.
  update public.ai_generation_requests
  set response = null, updated_at = statement_timestamp()
  where user_id = p_user_id and status = 'succeeded' and response is not null
    and updated_at < statement_timestamp() - interval '24 hours';
  delete from public.ai_generation_requests
  where user_id = p_user_id and status <> 'pending'
    and updated_at < statement_timestamp() - interval '30 days';

  select * into request_row from public.ai_generation_requests
  where user_id = p_user_id and request_id = p_request_id;
  if found then
    if request_row.status = 'pending'
       and request_row.updated_at < statement_timestamp() - interval '15 minutes' then
      update public.ai_generation_requests
      set status = 'failed', error_code = 'stale_reservation', updated_at = statement_timestamp()
      where user_id = p_user_id and request_id = p_request_id and status = 'pending';
      return jsonb_build_object('state', 'failed');
    end if;
    return jsonb_build_object('state', request_row.status, 'response', request_row.response);
  end if;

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

  if profile_row.ai_generations_reset_at <= statement_timestamp() - interval '1 month' then
    update public.profiles set ai_generations_used = 0,
      ai_generations_reset_at = statement_timestamp() where id = p_user_id;
    profile_row.ai_generations_used := 0;
  end if;
  update public.ai_generation_requests
  set status = 'failed', error_code = 'stale_reservation', updated_at = statement_timestamp()
  where user_id = p_user_id and status = 'pending'
    and updated_at < statement_timestamp() - interval '15 minutes';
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

create or replace function public.check_edge_rate_limit(
  p_scope text, p_key_hash text, p_limit integer, p_window_seconds integer
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare current_count integer; current_bucket timestamptz;
begin
  if p_scope is null or length(p_scope) not between 1 and 80
     or p_key_hash !~ '^[0-9a-f]{64}$' or p_limit not between 1 and 10000
     or p_window_seconds not between 10 and 86400 then return false; end if;
  current_bucket := to_timestamp(
    floor(extract(epoch from statement_timestamp()) / p_window_seconds) * p_window_seconds
  );
  insert into public.edge_rate_limits(scope, key_hash, bucket_start)
  values (p_scope, p_key_hash, current_bucket)
  on conflict (scope, key_hash, bucket_start) do update
  set request_count = public.edge_rate_limits.request_count + 1,
      updated_at = statement_timestamp()
  returning request_count into current_count;
  if mod(pg_catalog.hashtext(p_key_hash), 100) = 0 then
    delete from public.edge_rate_limits
    where updated_at < statement_timestamp() - interval '2 days';
  end if;
  return current_count <= p_limit;
end;
$$;

revoke all on function public.begin_ai_generation(uuid, uuid) from public, anon, authenticated;
revoke all on function public.check_edge_rate_limit(text, text, integer, integer) from public, anon, authenticated;
grant execute on function public.begin_ai_generation(uuid, uuid) to service_role;
grant execute on function public.check_edge_rate_limit(text, text, integer, integer) to service_role;
