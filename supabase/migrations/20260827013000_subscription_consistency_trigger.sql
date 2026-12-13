-- Enforce subscription consistency on public.profiles
-- Prevents contradictory states (e.g. tier = 'free' with active provider subscription)
create or replace function public.maintain_subscription_consistency()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.subscription_tier = 'free' then
    if new.subscription_status not in ('inactive', 'expired') then
      new.subscription_status := 'inactive';
    end if;
    new.lemon_squeezy_subscription_id := null;
    new.current_period_end := null;
    new.billing_interval := null;
  end if;
  return new;
end;
$$;

revoke all on function public.maintain_subscription_consistency() from public, anon, authenticated;
grant execute on function public.maintain_subscription_consistency() to service_role;

drop trigger if exists trg_maintain_subscription_consistency on public.profiles;
create trigger trg_maintain_subscription_consistency
before insert or update of subscription_tier, subscription_status on public.profiles
for each row
execute function public.maintain_subscription_consistency();
