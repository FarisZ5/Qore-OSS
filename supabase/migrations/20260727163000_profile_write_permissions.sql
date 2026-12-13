-- Remove legacy broad privileges from browser roles.
-- Authenticated users retain SELECT plus column-scoped UPDATE(full_name).

revoke delete, truncate, trigger, references on table public.profiles from anon, authenticated;

-- Keep this explicit and idempotent if an older grant is reintroduced before
-- the migration runs in another environment.
revoke insert, update on table public.profiles from authenticated;
grant update (full_name) on table public.profiles to authenticated;
