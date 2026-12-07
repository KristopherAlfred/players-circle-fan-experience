\set ON_ERROR_STOP on

-- FanCircle Staging schema-only acceptance checks. Read-only.
-- Run after the canonical schema migration and BEFORE any application data restore.

begin transaction read only;
set local statement_timeout = '60s';
set local lock_timeout = '3s';

do $$
declare
  expected_tables constant text[] := array[
    'athlete_ai_insights', 'athlete_bio_links', 'athlete_fan_apps',
    'athlete_members', 'athlete_registry', 'athlete_registry_private',
    'athlete_themes', 'athletes', 'brand_identities', 'brand_invites',
    'brand_members', 'brand_organizations', 'brand_proposal_activity',
    'brand_proposals', 'brand_provider_assets', 'brand_shortlist',
    'circle_community_posts', 'circle_event_approvals', 'circle_event_rsvps',
    'circle_event_status_log', 'circle_events', 'circle_members', 'circle_reports',
    'fan_news_access', 'instagram_account_stats', 'instagram_auth',
    'instagram_media', 'live_chat_messages', 'live_sessions', 'onboarding_state',
    'platform_connections', 'platform_follower_snapshots', 'profiles',
    'sponsor_assets', 'user_roles', 'youtube_auth', 'youtube_channel_stats',
    'youtube_videos'
  ];
  expected_functions constant text[] := array[
    'accept_brand_invites', 'brand_event_totals', 'brand_org_add_owner',
    'brand_proposal_guard', 'brand_proposal_log', 'circle_check_in',
    'circle_event_spots', 'circle_rsvp_capacity', 'circle_rsvp_promote',
    'create_circle_profile', 'grant_bootstrap_admin', 'has_role',
    'is_brand_member', 'log_circle_event_status', 'manages_any_athlete',
    'manages_athlete', 'registry_conflicts', 'registry_metrics',
    'set_fan_news_access_updated_at', 'set_updated_at',
    'stamp_circle_event_publish', 'stamp_sponsor_approval'
  ];
  actual_count bigint;
  item record;
  missing text;
begin
  select count(*) into actual_count
  from pg_catalog.pg_tables
  where schemaname = 'public';
  if actual_count <> 38 then
    raise exception 'VERIFY FAILED: expected 38 public tables, found %', actual_count;
  end if;

  select string_agg(name, ', ' order by name) into missing
  from unnest(expected_tables) as name
  where to_regclass('public.' || name) is null;
  if missing is not null then
    raise exception 'VERIFY FAILED: missing tables: %', missing;
  end if;

  select count(*) into actual_count
  from pg_catalog.pg_proc p
  join pg_catalog.pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public';
  if actual_count <> 22 then
    raise exception 'VERIFY FAILED: expected 22 public functions, found %', actual_count;
  end if;

  select string_agg(name, ', ' order by name) into missing
  from unnest(expected_functions) as name
  where not exists (
    select 1
    from pg_catalog.pg_proc p
    join pg_catalog.pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = name
  );
  if missing is not null then
    raise exception 'VERIFY FAILED: missing functions: %', missing;
  end if;

  select count(*) into actual_count
  from pg_catalog.pg_class c
  join pg_catalog.pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity;
  if actual_count <> 0 then
    raise exception 'VERIFY FAILED: % public tables do not have RLS enabled', actual_count;
  end if;

  select count(*) into actual_count
  from pg_catalog.pg_policies
  where schemaname = 'public';
  if actual_count <> 94 then
    raise exception 'VERIFY FAILED: expected 94 public policies, found %', actual_count;
  end if;

  select count(*) into actual_count
  from pg_catalog.pg_trigger t
  join pg_catalog.pg_class c on c.oid = t.tgrelid
  join pg_catalog.pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and not t.tgisinternal;
  if actual_count <> 18 then
    raise exception 'VERIFY FAILED: expected 18 public triggers, found %', actual_count;
  end if;

  select count(*) into actual_count
  from pg_catalog.pg_trigger t
  join pg_catalog.pg_class c on c.oid = t.tgrelid
  join pg_catalog.pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'auth' and c.relname = 'users' and not t.tgisinternal
    and t.tgname in ('circle_profile_signup', 'grant_bootstrap_admin');
  if actual_count <> 2 then
    raise exception 'VERIFY FAILED: expected 2 application auth triggers, found %', actual_count;
  end if;

  select count(*) into actual_count
  from storage.buckets
  where id in ('circle-event-media', 'sponsor-logos') and public = false;
  if actual_count <> 2 then
    raise exception 'VERIFY FAILED: expected two private application buckets, found %', actual_count;
  end if;

  select count(*) into actual_count
  from pg_catalog.pg_policies
  where schemaname = 'storage' and tablename = 'objects'
    and policyname in (
      'sponsor_storage_admin_read', 'sponsor_storage_admin_insert',
      'Event media upload', 'Event media read',
      'sponsor_storage_admin_update', 'sponsor_storage_admin_delete'
    );
  if actual_count <> 6 then
    raise exception 'VERIFY FAILED: expected 6 application storage policies, found %', actual_count;
  end if;

  if not exists (select 1 from pg_catalog.pg_extension where extname = 'pg_cron') then
    raise exception 'VERIFY FAILED: pg_cron extension is missing';
  end if;

  if exists (select 1 from cron.job where active) then
    raise exception 'VERIFY FAILED: active cron jobs are not allowed during schema-only restore';
  end if;

  for item in
    select tablename from pg_catalog.pg_tables where schemaname = 'public' order by tablename
  loop
    execute format('select count(*) from public.%I', item.tablename) into actual_count;
    if actual_count <> 0 then
      raise exception 'VERIFY FAILED: public.% contains % rows before data restore', item.tablename, actual_count;
    end if;
  end loop;

  -- Counts are not definition parity: catalog-fingerprint.sql and comparison
  -- against the approved reference are mandatory companion checks.
  if exists (select 1 from pg_index i join pg_class c on c.oid = i.indrelid
             join pg_namespace n on n.oid = c.relnamespace
             where n.nspname = 'public' and (not i.indisvalid or not i.indisready)) then
    raise exception 'VERIFY FAILED: invalid or unfinished public index';
  end if;
  if exists (select 1 from pg_constraint c join pg_namespace n on n.oid = c.connamespace
             where n.nspname = 'public' and not c.convalidated) then
    raise exception 'VERIFY FAILED: unvalidated public constraint';
  end if;
  if exists (select 1 from pg_trigger t join pg_class c on c.oid = t.tgrelid
             join pg_namespace n on n.oid = c.relnamespace
             where n.nspname = 'public' and not t.tgisinternal and t.tgenabled <> 'O') then
    raise exception 'VERIFY FAILED: public trigger is not normally enabled';
  end if;
  if exists (select 1 from auth.users) or exists (select 1 from storage.objects) then
    raise exception 'VERIFY FAILED: users or object metadata present before data restore';
  end if;
  if not has_schema_privilege('authenticated', 'public', 'USAGE')
     or not has_schema_privilege('service_role', 'public', 'USAGE') then
    raise exception 'VERIFY FAILED: required public schema usage grant missing';
  end if;
  foreach missing in array expected_tables loop
    if not (select bool_and(has_table_privilege('service_role', 'public.' || quote_ident(missing), privilege))
            from unnest(array['SELECT','INSERT','UPDATE','DELETE']) privilege) then
      raise exception 'VERIFY FAILED: service role has no required table access to %', missing;
    end if;
  end loop;
end
$$;

select 'SCHEMA-ONLY VERIFICATION PASSED' as result,
       (select count(*) from pg_catalog.pg_tables where schemaname = 'public') as public_tables,
       (select count(*) from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public') as public_functions,
       (select count(*) from pg_catalog.pg_policies where schemaname = 'public') as public_policies;

rollback;
