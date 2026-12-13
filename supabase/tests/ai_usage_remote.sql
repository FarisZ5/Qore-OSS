-- Rollback-only AI entitlement, quota, idempotency, and privilege checks.
begin;

do $$
declare
  target_user uuid;
  first_request uuid := gen_random_uuid();
  second_request uuid := gen_random_uuid();
  failed_request uuid := gen_random_uuid();
  result jsonb;
begin
  select id into target_user
  from public.profiles
  order by id
  limit 1
  for update;
  if target_user is null then raise exception 'integration_test_requires_a_profile'; end if;

  delete from public.ai_generation_requests where user_id = target_user;
  update public.profiles
  set subscription_tier = 'starter', subscription_status = 'active',
      current_period_end = now() + interval '1 month',
      ai_generations_used = 19, ai_generations_reset_at = now()
  where id = target_user;

  result := public.begin_ai_generation(target_user, first_request);
  if result->>'state' <> 'ready' then raise exception 'last_credit_not_reserved:%', result; end if;

  result := public.begin_ai_generation(target_user, second_request);
  if result->>'state' <> 'exhausted' then raise exception 'pending_credit_not_counted:%', result; end if;

  result := public.complete_ai_generation(target_user, first_request, '{"plan":{"plan_name":"test","muscle_groups":[]}}');
  if result->>'state' <> 'succeeded' then raise exception 'completion_failed:%', result; end if;
  result := public.complete_ai_generation(target_user, first_request, '{"plan":{"plan_name":"different","muscle_groups":[]}}');
  if result->>'state' <> 'succeeded' then raise exception 'idempotent_completion_failed:%', result; end if;
  if (select ai_generations_used from public.profiles where id = target_user) <> 20 then
    raise exception 'duplicate_completion_consumed_twice';
  end if;

  update public.profiles set ai_generations_used = 0 where id = target_user;
  result := public.begin_ai_generation(target_user, failed_request);
  if result->>'state' <> 'ready' then raise exception 'failure_reservation_failed:%', result; end if;
  perform public.fail_ai_generation(target_user, failed_request, 'provider_failure');
  if (select ai_generations_used from public.profiles where id = target_user) <> 0 then
    raise exception 'failed_generation_consumed_credit';
  end if;

  -- Status lookup tests
  result := public.check_ai_generation_status(target_user, first_request);
  if result->>'code' <> 'generation_succeeded' or result->'response'->'plan'->>'plan_name' <> 'test' then
    raise exception 'status_check_succeeded_failed:%', result;
  end if;

  result := public.check_ai_generation_status(target_user, failed_request);
  if result->>'code' <> 'generation_failed' then
    raise exception 'status_check_failed_failed:%', result;
  end if;

  result := public.check_ai_generation_status(target_user, gen_random_uuid());
  if result->>'code' <> 'generation_not_found' then
    raise exception 'status_check_not_found_failed:%', result;
  end if;

  -- Stale pending expiration & race condition tests
  declare
    stale_request uuid := gen_random_uuid();
  begin
    result := public.begin_ai_generation(target_user, stale_request);
    -- Artificially age the request past the 90s TTL
    update public.ai_generation_requests
    set updated_at = now() - interval '95 seconds'
    where request_id = stale_request;

    -- Status check should auto-expire it
    result := public.check_ai_generation_status(target_user, stale_request);
    if result->>'code' <> 'generation_expired' then
      raise exception 'stale_pending_not_expired_by_status_check:%', result;
    end if;

    -- Late worker complete attempt should fail and NOT consume usage
    result := public.complete_ai_generation(target_user, stale_request, '{"plan":{"plan_name":"late"}}');
    if result->>'state' = 'succeeded' then
      raise exception 'late_complete_after_stale_succeeded';
    end if;
  end;

  update public.profiles set subscription_status = 'past_due' where id = target_user;
  result := public.begin_ai_generation(target_user, gen_random_uuid());
  if result->>'state' <> 'not_entitled' then raise exception 'past_due_retained_access:%', result; end if;

  if has_function_privilege('authenticated', 'public.begin_ai_generation(uuid,uuid)', 'execute') then
    raise exception 'browser_can_begin_ai_generation';
  end if;
  if has_function_privilege('authenticated', 'public.check_ai_generation_status(uuid,uuid)', 'execute') then
    raise exception 'browser_can_check_ai_generation_status';
  end if;
  if has_function_privilege('authenticated', 'public.check_edge_rate_limit(text,text,integer,integer)', 'execute') then
    raise exception 'browser_can_mutate_rate_limits';
  end if;
end;
$$;

rollback;

