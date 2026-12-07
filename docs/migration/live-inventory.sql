\set ON_ERROR_STOP on

-- Players Circle live migration inventory.
-- Authorized engineers only. Run during an approved low-impact window.
-- This script uses a READ ONLY transaction and emits metadata/aggregate counts,
-- not user rows, object paths, secret values, function bodies, or job commands.
-- Some auth/storage/cron queries require elevated source-database privileges.

begin transaction read only;
set local statement_timeout = '60s';
set local lock_timeout = '3s';

select 'database' as section, current_database() as name,
       current_setting('server_version') as value;

select 'schema' as section, nspname as name
from pg_catalog.pg_namespace
where nspname not like 'pg_%'
  and nspname <> 'information_schema'
order by nspname;

select 'extension' as section, extname as name,
       nspname as schema_name, extversion as version
from pg_catalog.pg_extension e
join pg_catalog.pg_namespace n on n.oid = e.extnamespace
order by extname;

select 'enum' as section, n.nspname as schema_name,
       t.typname as name,
       string_agg(e.enumlabel, ',' order by e.enumsortorder) as labels
from pg_catalog.pg_type t
join pg_catalog.pg_namespace n on n.oid = t.typnamespace
join pg_catalog.pg_enum e on e.enumtypid = t.oid
where n.nspname = 'public'
group by n.nspname, t.typname
order by t.typname;

select 'table' as section, schemaname as schema_name,
       tablename as name, rowsecurity as rls_enabled
from pg_catalog.pg_tables
where schemaname = 'public'
order by tablename;

select 'column' as section, table_schema as schema_name,
       table_name, column_name, data_type, is_nullable,
       column_default
from information_schema.columns
where table_schema = 'public'
order by table_name, ordinal_position;

select 'constraint' as section, n.nspname as schema_name,
       rel.relname as table_name, con.conname as name,
       con.contype as type, pg_catalog.pg_get_constraintdef(con.oid) as definition
from pg_catalog.pg_constraint con
join pg_catalog.pg_class rel on rel.oid = con.conrelid
join pg_catalog.pg_namespace n on n.oid = rel.relnamespace
where n.nspname = 'public'
order by rel.relname, con.conname;

select 'index' as section, schemaname as schema_name,
       tablename as table_name, indexname as name, indexdef as definition
from pg_catalog.pg_indexes
where schemaname = 'public'
order by tablename, indexname;

select 'sequence' as section, sequence_schema as schema_name,
       sequence_name as name
from information_schema.sequences
where sequence_schema = 'public'
order by sequence_name;

select 'view' as section, table_schema as schema_name, table_name as name
from information_schema.views
where table_schema = 'public'
order by table_name;

select 'function' as section, n.nspname as schema_name,
       p.proname as name,
       pg_catalog.pg_get_function_identity_arguments(p.oid) as arguments,
       pg_catalog.pg_get_function_result(p.oid) as result_type,
       p.prosecdef as security_definer
from pg_catalog.pg_proc p
join pg_catalog.pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
order by p.proname, arguments;

select 'trigger' as section, n.nspname as schema_name,
       c.relname as table_name, t.tgname as name,
       t.tgenabled as enabled_state
from pg_catalog.pg_trigger t
join pg_catalog.pg_class c on c.oid = t.tgrelid
join pg_catalog.pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and not t.tgisinternal
order by c.relname, t.tgname;

select 'rls_policy' as section, schemaname as schema_name,
       tablename as table_name, policyname as name,
       permissive, roles, cmd, qual, with_check
from pg_catalog.pg_policies
where schemaname = 'public'
order by tablename, policyname;

select 'table_grant' as section, grantee, table_schema as schema_name,
       table_name, privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
order by table_name, grantee, privilege_type;

select 'database_role' as section, rolname as name,
       rolsuper as superuser, rolinherit as inherit,
       rolcreaterole as create_role, rolcreatedb as create_db,
       rolcanlogin as can_login, rolbypassrls as bypass_rls
from pg_catalog.pg_roles
where rolname not like 'pg_%'
order by rolname;

-- Exact public-table counts. This may be expensive on large tables; run only
-- during the approved source inventory window. Emits counts via NOTICE without
-- creating temporary tables; CREATE TABLE is forbidden in read-only transactions.

do $$
declare
  item record;
  row_count bigint;
begin
  for item in
    select schemaname, tablename
    from pg_catalog.pg_tables
    where schemaname = 'public'
    order by tablename
  loop
    execute format('select count(*)::bigint from %I.%I', item.schemaname, item.tablename) into row_count;
    raise notice 'table_count: %', jsonb_build_object('schema',item.schemaname,'table',item.tablename,'count',row_count);
  end loop;
end
$$;

-- Auth: aggregate counts only; no UUIDs, emails, hashes, tokens, or metadata.
select 'auth_user_count' as section, count(*)::bigint as value
from auth.users;

select 'auth_identity_count_by_provider' as section, provider, count(*)::bigint as value
from auth.identities
group by provider
order by provider;

-- Storage: bucket configuration and aggregate counts only; no object keys.
select 'storage_bucket' as section, id, name, public,
       file_size_limit, allowed_mime_types
from storage.buckets
order by name;

select 'storage_object_count' as section, bucket_id,
       count(*)::bigint as object_count,
       coalesce(sum((metadata->>'size')::bigint), 0)::bigint as total_bytes
from storage.objects
group by bucket_id
order by bucket_id;

-- Scheduled jobs: no command, destination URL, payload, or credential output.
do $$
declare item record;
begin
  if to_regclass('cron.job') is not null then
    for item in execute 'select jobid, schedule, database, username, active from cron.job order by jobid' loop
      raise notice 'cron_job: %', to_jsonb(item);
    end loop;
  else
    raise notice 'cron_job: extension/table absent';
  end if;
  if to_regclass('supabase_migrations.schema_migrations') is not null then
    for item in execute 'select version from supabase_migrations.schema_migrations order by version' loop
      raise notice 'supabase_migration: %', to_jsonb(item);
    end loop;
  else
    raise notice 'supabase_migration: ledger absent';
  end if;
  if to_regclass('drizzle.__drizzle_migrations') is not null then
    for item in execute 'select id, hash, created_at from drizzle.__drizzle_migrations order by id' loop
      raise notice 'drizzle_migration: %', to_jsonb(item);
    end loop;
  else
    raise notice 'drizzle_migration: ledger absent';
  end if;
end $$;

rollback;
