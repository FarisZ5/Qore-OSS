-- Rollback-only integration checks for the linked database.
-- This locks one existing profile inside the transaction, does not return its ID,
-- and restores every value with the final ROLLBACK.

begin;

do $$
declare
  target_user uuid;
  first_used_at timestamptz;
  test_subscription_id text := 'codex_test_' || gen_random_uuid()::text;
  second_subscription_id text := 'codex_test_' || gen_random_uuid()::text;
  result text;
begin
  select id into target_user
  from public.profiles
  order by id
  limit 1
  for update;

  if target_user is null then
    raise exception 'integration_test_requires_a_profile';
  end if;

  update public.profiles
  set trial_used_at = null,
      trial_checkout_reserved_at = null,
      trial_checkout_reservation_expires_at = null,
      lemon_squeezy_subscription_id = null,
      subscription_status = 'expired',
      subscription_tier = 'free',
      billing_event_updated_at = null
  where id = target_user;

  if public.reserve_starter_trial(target_user) is not true then
    raise exception 'eligible_reservation_failed';
  end if;
  if public.reserve_starter_trial(target_user) is not false then
    raise exception 'duplicate_reservation_was_granted';
  end if;
  if public.release_starter_trial_reservation(target_user) is not true then
    raise exception 'reservation_release_failed';
  end if;
  if public.release_starter_trial_reservation(target_user) is not false then
    raise exception 'repeated_release_was_not_idempotent';
  end if;

  update public.profiles
  set trial_checkout_reserved_at = now() - interval '31 minutes',
      trial_checkout_reservation_expires_at = now() - interval '1 minute'
  where id = target_user;
  if public.reserve_starter_trial(target_user) is not true then
    raise exception 'expired_reservation_was_not_replaced';
  end if;

  update public.profiles
  set trial_used_at = now(),
      trial_checkout_reserved_at = null,
      trial_checkout_reservation_expires_at = null
  where id = target_user;
  if public.reserve_starter_trial(target_user) is not false then
    raise exception 'consumed_trial_was_regranted';
  end if;
  if public.reserve_starter_trial(gen_random_uuid()) is not false then
    raise exception 'missing_profile_was_eligible';
  end if;

  update public.profiles set trial_used_at = null where id = target_user;
  result := public.apply_lemon_squeezy_subscription_event(target_user, jsonb_build_object(
    'subscription_id', test_subscription_id,
    'variant_id', '1856788',
    'tier', 'starter',
    'interval', 'monthly',
    'status', 'on_trial',
    'trial_ends_at', (now() + interval '7 days')::text,
    'current_period_end', (now() + interval '7 days')::text,
    'updated_at', now()::text,
    'is_trial', true,
    'reset_usage', true,
    'is_expired', false
  ));
  if result <> 'applied' then raise exception 'trial_webhook_failed:%', result; end if;
  select trial_used_at into first_used_at from public.profiles where id = target_user;
  if first_used_at is null then raise exception 'trial_was_not_consumed'; end if;

  result := public.apply_lemon_squeezy_subscription_event(target_user, jsonb_build_object(
    'subscription_id', test_subscription_id,
    'variant_id', '1856788',
    'tier', 'starter',
    'interval', 'monthly',
    'status', 'on_trial',
    'trial_ends_at', (now() + interval '7 days')::text,
    'current_period_end', (now() + interval '7 days')::text,
    'updated_at', now()::text,
    'is_trial', true,
    'reset_usage', true,
    'is_expired', false
  ));
  if result <> 'applied' then raise exception 'duplicate_webhook_failed:%', result; end if;
  if (select trial_used_at from public.profiles where id = target_user) <> first_used_at then
    raise exception 'duplicate_webhook_changed_trial_history';
  end if;

  result := public.apply_lemon_squeezy_subscription_event(target_user, jsonb_build_object(
    'subscription_id', test_subscription_id,
    'variant_id', '1856788',
    'tier', 'starter',
    'interval', 'monthly',
    'status', 'cancelled',
    'current_period_end', (now() + interval '7 days')::text,
    'updated_at', (now() + interval '1 minute')::text,
    'is_trial', false,
    'reset_usage', false,
    'is_expired', false
  ));
  if result <> 'applied' then raise exception 'cancellation_webhook_failed:%', result; end if;
  if (select trial_used_at from public.profiles where id = target_user) <> first_used_at then
    raise exception 'cancellation_restored_trial';
  end if;

  result := public.apply_lemon_squeezy_subscription_event(target_user, jsonb_build_object(
    'subscription_id', test_subscription_id,
    'variant_id', '1856788',
    'tier', 'starter',
    'interval', 'monthly',
    'status', 'expired',
    'updated_at', (now() + interval '2 minutes')::text,
    'is_trial', false,
    'reset_usage', false,
    'is_expired', true
  ));
  if result <> 'applied' then raise exception 'expiration_webhook_failed:%', result; end if;
  if (select trial_used_at from public.profiles where id = target_user) <> first_used_at then
    raise exception 'expiration_restored_trial';
  end if;

  result := public.apply_lemon_squeezy_subscription_event(target_user, jsonb_build_object(
    'subscription_id', test_subscription_id,
    'variant_id', '1856788',
    'tier', 'starter',
    'interval', 'monthly',
    'status', 'active',
    'current_period_end', (now() + interval '1 month')::text,
    'updated_at', (now() + interval '90 seconds')::text,
    'is_trial', false,
    'reset_usage', false,
    'is_expired', false
  ));
  if result <> 'stale' then raise exception 'stale_event_was_not_rejected:%', result; end if;
  if (select subscription_status from public.profiles where id = target_user) <> 'expired' then
    raise exception 'stale_event_overwrote_expiration';
  end if;

  -- Product rule: a paid Starter Monthly subscription with no provider trial
  -- does not claim the one-time trial. Active-subscription checks still prevent
  -- another checkout while that paid subscription exists.
  update public.profiles set trial_used_at = null where id = target_user;
  result := public.apply_lemon_squeezy_subscription_event(target_user, jsonb_build_object(
    'subscription_id', second_subscription_id,
    'variant_id', '1856788',
    'tier', 'starter',
    'interval', 'monthly',
    'status', 'active',
    'current_period_end', (now() + interval '1 month')::text,
    'updated_at', (now() + interval '3 minutes')::text,
    'is_trial', false,
    'reset_usage', true,
    'is_expired', false
  ));
  if result <> 'applied' then raise exception 'paid_starter_webhook_failed:%', result; end if;
  if (select trial_used_at from public.profiles where id = target_user) is not null then
    raise exception 'paid_starter_was_mistaken_for_trial';
  end if;

  result := public.apply_lemon_squeezy_subscription_event(target_user, jsonb_build_object(
    'subscription_id', test_subscription_id,
    'variant_id', '1856788',
    'tier', 'starter',
    'interval', 'monthly',
    'status', 'expired',
    'updated_at', (now() + interval '4 minutes')::text,
    'is_trial', false,
    'reset_usage', false,
    'is_expired', true
  ));
  if result <> 'subscription_mismatch' then raise exception 'old_subscription_event_was_not_rejected:%', result; end if;
  if (select lemon_squeezy_subscription_id from public.profiles where id = target_user) <> second_subscription_id then
    raise exception 'old_subscription_event_overwrote_new_subscription';
  end if;
end;
$$;

rollback;
