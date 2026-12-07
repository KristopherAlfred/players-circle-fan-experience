alter table public.brand_organizations add column if not exists domain text;

create table public.brand_identities (
  domain text primary key,
  canonical_name text not null,
  logo_square text,
  logo_wordmark_light text,
  logo_wordmark_dark text,
  primary_color text not null default '#E1261C',
  secondary_color text,
  accent_color text,
  provenance text not null default 'name-fallback',
  verified boolean not null default false,
  needs_review boolean not null default true,
  synced_at timestamptz not null default now(),
  updated_by uuid
);
grant select, insert, update, delete on public.brand_identities to authenticated;
grant all on public.brand_identities to service_role;
alter table public.brand_identities enable row level security;
create policy "Members read own brand identity; admins read all" on public.brand_identities for select to authenticated
using ((select public.has_role((select auth.uid()), 'admin')) or domain in (select o.domain from public.brand_organizations o join public.brand_members m on m.org_id = o.id where m.user_id = (select auth.uid())));
create policy "Admins insert brand identities" on public.brand_identities for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins update brand identities" on public.brand_identities for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete brand identities" on public.brand_identities for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create table public.athlete_registry (
  id uuid primary key default gen_random_uuid(),
  canonical_name text not null unique,
  athlete_id uuid references public.athletes(id) on delete set null,
  sport text, league text, team text,
  home_markets text[] not null default '{}',
  topics text[] not null default '{}',
  event_types text[] not null default '{}',
  photo_url text,
  relationship text not null default 'unverified' check (relationship in ('signed_partner','creator','investor','featured','unverified')),
  availability text not null default 'unconfirmed' check (availability in ('unconfirmed','available','unavailable')),
  needs_approval boolean not null default true,
  is_active boolean not null default true,
  source text not null default '',
  source_url text,
  updated_at timestamptz not null default now()
);
create index athlete_registry_athlete_id_idx on public.athlete_registry(athlete_id);
grant select, insert, update, delete on public.athlete_registry to authenticated;
grant all on public.athlete_registry to service_role;
alter table public.athlete_registry enable row level security;
create policy "Signed-in users read registry" on public.athlete_registry for select to authenticated using (true);
create policy "Admins insert registry" on public.athlete_registry for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins update registry" on public.athlete_registry for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete registry" on public.athlete_registry for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create trigger athlete_registry_updated before update on public.athlete_registry for each row execute function public.set_updated_at();

create table public.athlete_registry_private (
  registry_id uuid primary key references public.athlete_registry(id) on delete cascade,
  conflict_categories text[] not null default '{}',
  exclusivity_notes text not null default '',
  manager_contact text not null default '',
  internal_notes text not null default '',
  updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.athlete_registry_private to authenticated;
grant all on public.athlete_registry_private to service_role;
alter table public.athlete_registry_private enable row level security;
create policy "Admins read private registry" on public.athlete_registry_private for select to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins insert private registry" on public.athlete_registry_private for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins update private registry" on public.athlete_registry_private for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete private registry" on public.athlete_registry_private for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create trigger athlete_registry_private_updated before update on public.athlete_registry_private for each row execute function public.set_updated_at();

-- Conflict yes/no for a brand category, without exposing the private notes.
create or replace function public.registry_conflicts(_category text)
returns table(registry_id uuid, conflicted boolean)
language sql stable security definer set search_path = public as $$
  select r.id, coalesce(exists (select 1 from unnest(p.conflict_categories) c where length(_category) > 0 and lower(c) = lower(_category)), false)
  from public.athlete_registry r left join public.athlete_registry_private p on p.registry_id = r.id
$$;
revoke execute on function public.registry_conflicts(text) from public, anon;
grant execute on function public.registry_conflicts(text) to authenticated, service_role;

-- Aggregate, de-duplicated counts from real Players Circle tables. Null when the athlete has no linked record.
create or replace function public.registry_metrics()
returns table(registry_id uuid, followers integer, events integer, rsvps integer, checked_in integer)
language sql stable security definer set search_path = public as $$
  select r.id,
    case when r.athlete_id is null then null else (select count(distinct m.user_id)::int from public.athlete_fan_apps f join public.circle_members m on m.app_slug = f.slug where f.athlete_id = r.athlete_id) end,
    case when r.athlete_id is null then null else (select count(*)::int from public.circle_events e where e.athlete_id = r.athlete_id and e.status = 'published') end,
    case when r.athlete_id is null then null else (select count(distinct v.user_id)::int from public.circle_event_rsvps v join public.circle_events e on e.id = v.event_id where e.athlete_id = r.athlete_id) end,
    case when r.athlete_id is null then null else (select count(*)::int from public.circle_event_rsvps v join public.circle_events e on e.id = v.event_id where e.athlete_id = r.athlete_id and v.checked_in_at is not null) end
  from public.athlete_registry r
$$;
revoke execute on function public.registry_metrics() from public, anon;
grant execute on function public.registry_metrics() to authenticated, service_role;

insert into public.athlete_registry (canonical_name, sport, league, home_markets, topics, event_types, relationship, source) values
 ('Travis Kelce','Football','NFL','{Kansas City}','{football,family,awareness,music,lifestyle}','{Fan Meet & Greet,Watch Party,Live Q&A}','featured','Featured in existing PlayersTV app content; partner status not verified'),
 ('Damian Lillard','Basketball','NBA','{Portland,Oakland}','{basketball,youth,community,music,sneaker}','{Youth Clinic,Fan Meet & Greet,Product Launch Experience}','featured','Featured in existing PlayersTV app content; partner status not verified'),
 ('Kyrie Irving','Basketball','NBA','{Dallas}','{basketball,sneaker,retail,youth,wellness}','{In-store Signing,Product Launch Experience,Youth Clinic}','featured','Featured in existing PlayersTV app content; partner status not verified'),
 ('Sloane Stephens','Tennis','WTA','{Miami}','{tennis,women,wellness,beauty,fashion}','{Youth Clinic,Live Q&A,Product Launch Experience}','featured','Featured in existing PlayersTV app content; partner status not verified'),
 ('Dr. Myron Rolle','Football · Medicine','NFL alumni','{Tallahassee,Boston}','{health,education,college,science,community}','{Live Q&A,Youth Clinic}','featured','Featured in existing PlayersTV app content; partner status not verified'),
 ('Dwyane Wade','Basketball','NBA alumni','{Miami,Chicago}','{fashion,luxury,lifestyle,basketball,wine}','{Fan Meet & Greet,Product Launch Experience}','featured','Featured in existing PlayersTV app content; partner status not verified'),
 ('Chris Paul','Basketball','NBA','{Phoenix,Winston-Salem}','{basketball,hbcu,college,leadership,education}','{Live Q&A,Youth Clinic,Creator Watch Party}','featured','Featured in existing PlayersTV app content; partner status not verified')
on conflict (canonical_name) do nothing;