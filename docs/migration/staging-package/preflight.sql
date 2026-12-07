\set ON_ERROR_STOP on

-- FanCircle Staging preflight. Read-only; run before the canonical migration.
-- Stop if this is not an empty application target.
-- Project identity must ALSO be checked in Supabase; SQL cannot attest the owner.

begin transaction read only;
set local statement_timeout = '30s';
set local lock_timeout = '3s';

select current_database() as database_name,
       current_setting('server_version') as postgres_version;

do $$
declare
  has_rows boolean;
begin
  if current_setting('server_version_num')::integer < 170000 then
    raise exception 'PREFLIGHT FAILED: PostgreSQL 17 or newer required by this baseline';
  end if;

  if to_regclass('auth.users') is null or to_regclass('storage.buckets') is null
     or to_regclass('storage.objects') is null then
    raise exception 'PREFLIGHT FAILED: required managed Auth/Storage tables are missing';
  end if;

  if exists (select 1 from unnest(array['anon','authenticated','service_role','supabase_admin']) r(name)
             where not exists (select 1 from pg_roles where rolname = r.name)) then
    raise exception 'PREFLIGHT FAILED: required managed database roles are missing';
  end if;

  if exists (select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
             where n.nspname = 'public'
             and not exists (select 1 from pg_depend d where d.classid = 'pg_class'::regclass
                             and d.objid = c.oid and d.deptype = 'e'))
     or exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                where n.nspname = 'public'
                and not exists (select 1 from pg_depend d where d.classid = 'pg_proc'::regclass
                                and d.objid = p.oid and d.deptype = 'e'))
     or exists (select 1 from pg_type t join pg_namespace n on n.oid = t.typnamespace
                where n.nspname = 'public' and t.typtype in ('e','d')
                and not exists (select 1 from pg_depend d where d.classid = 'pg_type'::regclass
                                and d.objid = t.oid and d.deptype = 'e')) then
    raise exception 'PREFLIGHT FAILED: unexpected public application objects exist';
  end if;

  -- Dynamic query avoids planning a relation that may not exist on a fresh project.
  if to_regclass('supabase_migrations.schema_migrations') is not null then
    execute 'select exists (select 1 from supabase_migrations.schema_migrations)' into has_rows;
    if has_rows then
      raise exception 'PREFLIGHT FAILED: destination migration ledger is not empty';
    end if;
  end if;
  if to_regclass('drizzle.__drizzle_migrations') is not null then
    execute 'select exists (select 1 from drizzle.__drizzle_migrations)' into has_rows;
    if has_rows then
      raise exception 'PREFLIGHT FAILED: destination Drizzle ledger is not empty';
    end if;
  end if;

  if exists (select 1 from storage.buckets) or exists (select 1 from storage.objects)
     or exists (select 1 from auth.users) then
    raise exception 'PREFLIGHT FAILED: destination contains users, buckets or objects; review target';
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

  if to_regclass('cron.job') is not null then
    execute 'select exists (select 1 from cron.job where active)' into has_rows;
    if has_rows then
      raise exception 'PREFLIGHT FAILED: active destination schedules exist';
    end if;
  end if;
end
$$;

select 'PREFLIGHT PASSED: empty application target' as result;

rollback;
