\set ON_ERROR_STOP on

-- FanCircle Staging preflight. Read-only; run before the canonical migration.
-- Stop if this is not an empty application target or the baseline already exists.

begin transaction read only;

select current_database() as database_name,
       current_setting('server_version') as postgres_version;

do $$
begin
  if exists (
    select 1 from pg_catalog.pg_tables where schemaname = 'public'
  ) then
    raise exception 'PREFLIGHT FAILED: public schema is not empty; do not apply the baseline';
  end if;

  if to_regclass('supabase_migrations.schema_migrations') is not null
     and exists (
       select 1
       from supabase_migrations.schema_migrations
       where version = '20261207000000'
     ) then
    raise exception 'PREFLIGHT FAILED: canonical baseline is already recorded';
  end if;

  if exists (
    select 1
    from storage.buckets
    where id in ('circle-event-media', 'sponsor-logos')
  ) then
    raise exception 'PREFLIGHT FAILED: application buckets already exist; review drift';
  end if;

  if exists (
    select 1
    from pg_catalog.pg_trigger t
    join pg_catalog.pg_class c on c.oid = t.tgrelid
    join pg_catalog.pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'auth'
      and c.relname = 'users'
      and not t.tgisinternal
      and t.tgname in ('circle_profile_signup', 'grant_bootstrap_admin')
  ) then
    raise exception 'PREFLIGHT FAILED: application auth triggers already exist; review drift';
  end if;
end
$$;

select 'PREFLIGHT PASSED: empty application target' as result;

rollback;
