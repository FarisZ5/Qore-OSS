-- Rollback-only AppSumo Licensing lifecycle checks for local or linked staging.
-- Run only after 20260907120000_appsumo_licensing.sql has been applied.

begin;

do $$
declare
  target_user uuid;
  other_user uuid;
  starter_key uuid := gen_random_uuid();
  pro_key uuid := gen_random_uuid();
  elite_key uuid := gen_random_uuid();
  claim_hash text := repeat('a', 64);
  other_claim_hash text := repeat('b', 64);
  result text;
  claim_result jsonb;
  ai_result jsonb;
  ai_request_id uuid := gen_random_uuid();
begin
  select id into target_user from public.profiles order by id limit 1 for update;
  select id into other_user from public.profiles where id <> target_user order by id limit 1 for update;
  if target_user is null or other_user is null then
    raise exception 'integration_test_requires_two_profiles';
  end if;

  delete from public.appsumo_oauth_claims where claimed_by in (target_user, other_user);
  delete from public.appsumo_licenses where user_id in (target_user, other_user);

  result := public.apply_appsumo_license_event(
    repeat('1', 64), starter_key, null,
    'activate', 1, 2000000000001, 2000000000000, 'test activation'
  );
  if result <> 'applied' then raise exception 'activation_failed:%', result; end if;
  result := public.apply_appsumo_license_event(
    repeat('1', 64), starter_key, null,
    'activate', 1, 2000000000001, 2000000000000, 'test activation'
  );
  if result <> 'duplicate' then raise exception 'webhook_retry_not_idempotent:%', result; end if;

  result := public.prepare_appsumo_oauth_claim(starter_key, 1, claim_hash, now() + interval '15 minutes');
  if result <> 'created' then raise exception 'claim_prepare_failed:%', result; end if;
  claim_result := public.claim_appsumo_license(target_user, claim_hash);
  if claim_result->>'state' <> 'claimed' or claim_result->>'tier' <> 'starter' then
    raise exception 'claim_failed:%', claim_result;
  end if;
  claim_result := public.claim_appsumo_license(target_user, claim_hash);
  if claim_result->>'state' <> 'already_claimed' then raise exception 'safe_retry_failed:%', claim_result; end if;
  claim_result := public.claim_appsumo_license(other_user, claim_hash);
  if claim_result->>'state' <> 'claimed_by_another' then raise exception 'cross_account_reuse_failed:%', claim_result; end if;

  -- Lifetime access survives an expired ordinary subscription, and its monthly
  -- allowance resets independently of recurring billing.
  update public.profiles
  set subscription_tier = 'free', subscription_status = 'expired', current_period_end = null,
      ai_generations_used = 20, ai_generations_reset_at = now() - interval '1 month 1 minute'
  where id = target_user;
  ai_result := public.begin_ai_generation(target_user, ai_request_id);
  if ai_result->>'state' <> 'ready' or (ai_result->>'limit')::integer <> 20 then
    raise exception 'lifetime_reset_or_expired_subscription_failed:%', ai_result;
  end if;
  if (select ai_generations_used from public.profiles where id = target_user) <> 0 then
    raise exception 'monthly_allowance_did_not_reset';
  end if;
  perform public.fail_ai_generation(target_user, ai_request_id, 'integration_test_cleanup');

  -- An existing higher recurring plan remains the effective entitlement.
  update public.profiles
  set subscription_tier = 'elite', subscription_status = 'active',
      current_period_end = now() + interval '1 month'
  where id = target_user;
  ai_request_id := gen_random_uuid();
  ai_result := public.begin_ai_generation(target_user, ai_request_id);
  if ai_result->>'state' <> 'ready' or (ai_result->>'limit')::integer <> 200 then
    raise exception 'higher_subscription_was_downgraded:%', ai_result;
  end if;
  perform public.fail_ai_generation(target_user, ai_request_id, 'integration_test_cleanup');

  result := public.apply_appsumo_license_event(
    repeat('2', 64), pro_key, starter_key,
    'upgrade', 2, 2000000000101, 2000000000100, 'test upgrade'
  );
  if result <> 'applied' then raise exception 'upgrade_failed:%', result; end if;
  if not exists (select 1 from public.appsumo_licenses where license_key = pro_key and user_id = target_user and tier = 2 and status = 'active') then
    raise exception 'upgrade_did_not_preserve_user';
  end if;
  if exists (select 1 from public.appsumo_licenses where license_key = starter_key and status = 'active') then
    raise exception 'upgrade_left_old_license_active';
  end if;

  result := public.apply_appsumo_license_event(
    repeat('3', 64), elite_key, pro_key,
    'downgrade', 1, 2000000000201, 2000000000200, 'test downgrade'
  );
  if result <> 'applied' then raise exception 'downgrade_failed:%', result; end if;
  if not exists (select 1 from public.appsumo_licenses where license_key = elite_key and user_id = target_user and tier = 1 and status = 'active') then
    raise exception 'downgrade_did_not_apply';
  end if;

  result := public.apply_appsumo_license_event(
    repeat('4', 64), elite_key, null,
    'deactivate', 1, 2000000000301, 2000000000300, 'Refunded by the user'
  );
  if result <> 'applied' then raise exception 'deactivation_failed:%', result; end if;
  if exists (select 1 from public.appsumo_licenses where user_id = target_user and status = 'active') then
    raise exception 'deactivation_left_lifetime_access';
  end if;

  result := public.prepare_appsumo_oauth_claim(elite_key, 1, other_claim_hash, now() + interval '15 minutes');
  if result <> 'license_not_active' then raise exception 'deactivated_license_reclaimable:%', result; end if;
end;
$$;

rollback;
