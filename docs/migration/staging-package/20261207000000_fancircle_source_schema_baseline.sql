-- FanCircle Staging schema-only canonical baseline candidate.
-- Source: Homecoming Gathering Guide commit 2a7a66bd829b93789bce966253441e6a3870964f.
-- Source baseline captured December 2, 2026; live-source drift verification remains required.
-- Do not replay the four legacy Supabase or 22 Drizzle migrations over this baseline.
-- No application records, auth users, storage object bytes, seed rows, or active cron jobs.
-- Keep outside supabase/migrations until the restore plan and verification PR are approved.

--
-- PostgreSQL database dump
--


-- Dumped from database version 17.6
-- Dumped by pg_dump version 17.12

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: public; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA IF NOT EXISTS public;


--
-- Name: SCHEMA public; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON SCHEMA public IS 'standard public schema';


--
-- Name: app_role; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.app_role AS ENUM (
    'admin',
    'athlete',
    'brand'
);


--
-- Name: accept_brand_invites(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.accept_brand_invites() RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE _email text := lower(coalesce(auth.jwt()->>'email','')); _n integer := 0;
BEGIN
  IF auth.uid() IS NULL OR _email = '' THEN RETURN 0; END IF;
  INSERT INTO public.brand_members (org_id, user_id, role)
    SELECT org_id, auth.uid(), 'member' FROM public.brand_invites WHERE lower(email) = _email AND accepted_at IS NULL
    ON CONFLICT DO NOTHING;
  UPDATE public.brand_invites SET accepted_at = now() WHERE lower(email) = _email AND accepted_at IS NULL;
  GET DIAGNOSTICS _n = ROW_COUNT;
  RETURN _n;
END $$;


--
-- Name: brand_event_totals(uuid[]); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.brand_event_totals(_event_ids uuid[]) RETURNS TABLE(event_id uuid, rsvps integer, checked_in integer, capacity integer)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  SELECT e.id,
    (SELECT count(*)::int FROM public.circle_event_rsvps r WHERE r.event_id = e.id AND r.status <> 'cancelled'),
    (SELECT count(*)::int FROM public.circle_event_rsvps r WHERE r.event_id = e.id AND r.checked_in_at IS NOT NULL),
    e.capacity
  FROM public.circle_events e WHERE e.id = ANY(_event_ids) AND e.status = 'published'
$$;


--
-- Name: brand_org_add_owner(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.brand_org_add_owner() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
BEGIN
  INSERT INTO public.brand_members (org_id, user_id, role) VALUES (NEW.id, NEW.created_by, 'owner') ON CONFLICT DO NOTHING;
  RETURN NEW;
END $$;


--
-- Name: brand_proposal_guard(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.brand_proposal_guard() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE _admin boolean := public.has_role(auth.uid(),'admin');
        _brand boolean := public.is_brand_member(auth.uid(), OLD.org_id);
        _mgr boolean := public.manages_any_athlete(auth.uid(), OLD.athlete_ids);
BEGIN
  NEW.updated_at := now();
  IF NEW.org_id <> OLD.org_id OR NEW.created_by <> OLD.created_by THEN RAISE EXCEPTION 'Proposal ownership cannot change'; END IF;
  IF NOT _admin AND NEW.published_event_id IS DISTINCT FROM OLD.published_event_id THEN RAISE EXCEPTION 'Only PlayersTV can link a published event'; END IF;
  IF NEW.status = OLD.status THEN
    IF NOT _admin AND NOT (_brand AND OLD.status = 'draft') THEN RAISE EXCEPTION 'This proposal is locked while under review'; END IF;
    RETURN NEW;
  END IF;
  IF _admin THEN RETURN NEW; END IF;
  IF _brand AND ((OLD.status = 'draft' AND NEW.status = 'submitted') OR (OLD.status IN ('draft','submitted','in_review') AND NEW.status = 'withdrawn') OR (OLD.status = 'proposal_sent' AND NEW.status = 'negotiating')) THEN RETURN NEW; END IF;
  IF _mgr AND OLD.status = 'athlete_review' AND NEW.status IN ('athlete_approved','declined') THEN RETURN NEW; END IF;
  RAISE EXCEPTION 'Status change % -> % is not allowed for you', OLD.status, NEW.status;
END $$;


--
-- Name: brand_proposal_log(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.brand_proposal_log() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
BEGIN
  IF TG_OP = 'INSERT' OR NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO public.brand_proposal_activity (proposal_id, actor, from_status, to_status)
      VALUES (NEW.id, auth.uid(), CASE WHEN TG_OP = 'INSERT' THEN NULL ELSE OLD.status END, NEW.status);
  END IF;
  RETURN NEW;
END $$;


--
-- Name: circle_check_in(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.circle_check_in(_code text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE r record;
BEGIN
  SELECT t.*, e.title, e.athlete_id INTO r FROM public.circle_event_rsvps t JOIN public.circle_events e ON e.id = t.event_id
  WHERE t.code = upper(trim(_code));
  IF NOT FOUND THEN RETURN jsonb_build_object('result','not_found'); END IF;
  IF NOT (public.has_role(auth.uid(),'admin') OR public.manages_athlete(auth.uid(), r.athlete_id)) THEN
    RETURN jsonb_build_object('result','not_allowed'); END IF;
  IF r.status <> 'confirmed' THEN RETURN jsonb_build_object('result', r.status, 'event', r.title); END IF;
  IF r.checked_in_at IS NOT NULL THEN RETURN jsonb_build_object('result','already','event', r.title,'at', r.checked_in_at, 'tier', r.ticket_tier); END IF;
  UPDATE public.circle_event_rsvps SET checked_in_at = now() WHERE id = r.id;
  RETURN jsonb_build_object('result','ok','event', r.title, 'tier', r.ticket_tier);
END $$;


--
-- Name: circle_event_spots(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.circle_event_spots(_event_id uuid) RETURNS integer
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  SELECT count(*)::int FROM public.circle_event_rsvps r JOIN public.circle_events e ON e.id = r.event_id
  WHERE r.event_id = _event_id AND r.status = 'confirmed' AND e.status = 'published'
$$;


--
-- Name: circle_rsvp_capacity(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.circle_rsvp_capacity() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE cap integer; taken integer;
BEGIN
  SELECT capacity INTO cap FROM public.circle_events WHERE id = NEW.event_id FOR UPDATE;
  IF TG_OP = 'INSERT' THEN
    NEW.status := 'confirmed'; NEW.checked_in_at := NULL;
    IF cap IS NOT NULL THEN
      SELECT count(*) INTO taken FROM public.circle_event_rsvps WHERE event_id = NEW.event_id AND status = 'confirmed';
      IF taken >= cap THEN NEW.status := 'waitlist'; END IF;
    END IF;
  END IF;
  RETURN NEW;
END $$;


--
-- Name: circle_rsvp_promote(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.circle_rsvp_promote() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
BEGIN
  IF OLD.status = 'confirmed' AND NEW.status = 'cancelled' THEN
    UPDATE public.circle_event_rsvps SET status = 'confirmed'
    WHERE id = (SELECT id FROM public.circle_event_rsvps WHERE event_id = NEW.event_id AND status = 'waitlist' ORDER BY created_at LIMIT 1);
  END IF;
  RETURN NULL;
END $$;


--
-- Name: create_circle_profile(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.create_circle_profile() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$ BEGIN INSERT INTO public.profiles(id) VALUES (NEW.id) ON CONFLICT (id) DO NOTHING; RETURN NEW; END $$;


--
-- Name: grant_bootstrap_admin(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.grant_bootstrap_admin() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
BEGIN
  IF lower(NEW.email) = 'kris.alfred@playerstv.com' AND NEW.email_confirmed_at IS NOT NULL THEN
    INSERT INTO public.user_roles(user_id, role) VALUES (NEW.id, 'admin') ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END $$;


--
-- Name: has_role(uuid, public.app_role); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.has_role(_user_id uuid, _role public.app_role) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;


--
-- Name: is_brand_member(uuid, uuid, boolean); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.is_brand_member(_user_id uuid, _org_id uuid, _owner boolean DEFAULT false) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  SELECT EXISTS (SELECT 1 FROM public.brand_members WHERE user_id = _user_id AND org_id = _org_id AND (NOT _owner OR role = 'owner'))
$$;


--
-- Name: log_circle_event_status(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.log_circle_event_status() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
BEGIN
  IF TG_OP = 'INSERT' OR NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO public.circle_event_status_log(event_id, from_status, to_status, changed_by)
    VALUES (NEW.id, CASE WHEN TG_OP = 'UPDATE' THEN OLD.status END, NEW.status, auth.uid());
  END IF;
  RETURN NULL;
END $$;


--
-- Name: manages_any_athlete(uuid, uuid[]); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.manages_any_athlete(_user_id uuid, _ids uuid[]) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  SELECT EXISTS (SELECT 1 FROM public.athlete_members WHERE user_id = _user_id AND athlete_id = ANY(_ids))
$$;


--
-- Name: manages_athlete(uuid, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.manages_athlete(_user_id uuid, _athlete_id uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  SELECT EXISTS (SELECT 1 FROM public.athlete_members WHERE user_id = _user_id AND athlete_id = _athlete_id)
$$;


--
-- Name: registry_conflicts(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.registry_conflicts(_category text) RETURNS TABLE(registry_id uuid, conflicted boolean)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select r.id, coalesce(exists (select 1 from unnest(p.conflict_categories) c where length(_category) > 0 and lower(c) = lower(_category)), false)
  from public.athlete_registry r left join public.athlete_registry_private p on p.registry_id = r.id
$$;


--
-- Name: registry_metrics(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.registry_metrics() RETURNS TABLE(registry_id uuid, followers integer, events integer, rsvps integer, checked_in integer)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select r.id,
    case when r.athlete_id is null then null else (select count(distinct m.user_id)::int from public.athlete_fan_apps f join public.circle_members m on m.app_slug = f.slug where f.athlete_id = r.athlete_id) end,
    case when r.athlete_id is null then null else (select count(*)::int from public.circle_events e where e.athlete_id = r.athlete_id and e.status = 'published') end,
    case when r.athlete_id is null then null else (select count(distinct v.user_id)::int from public.circle_event_rsvps v join public.circle_events e on e.id = v.event_id where e.athlete_id = r.athlete_id) end,
    case when r.athlete_id is null then null else (select count(*)::int from public.circle_event_rsvps v join public.circle_events e on e.id = v.event_id where e.athlete_id = r.athlete_id and v.checked_in_at is not null) end
  from public.athlete_registry r
$$;


--
-- Name: set_fan_news_access_updated_at(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.set_fan_news_access_updated_at() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;


--
-- Name: set_updated_at(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.set_updated_at() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;


--
-- Name: stamp_circle_event_publish(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.stamp_circle_event_publish() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $$
BEGIN
  IF NEW.status = 'published' AND (TG_OP = 'INSERT' OR OLD.status <> 'published') THEN NEW.published_at := now(); END IF;
  RETURN NEW;
END $$;


--
-- Name: stamp_sponsor_approval(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.stamp_sponsor_approval() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $$
BEGIN
 IF TG_OP = 'UPDATE' AND (NEW.name, NEW.primary_color, NEW.text_color, NEW.accent_color, NEW.svg_markup, NEW.logo_path, NEW.official_source, NEW.original_url, NEW.logo_on_dark_svg, NEW.logo_on_light_svg, NEW.palette_status, NEW.logo_on_dark_url, NEW.logo_on_light_url, NEW.variant_source, NEW.verification, NEW.variants, NEW.brand_approval_reference, NEW.brand_approver, NEW.provenance_notes, NEW.logo_scale, NEW.backing) IS DISTINCT FROM (OLD.name, OLD.primary_color, OLD.text_color, OLD.accent_color, OLD.svg_markup, OLD.logo_path, OLD.official_source, OLD.original_url, OLD.logo_on_dark_svg, OLD.logo_on_light_svg, OLD.palette_status, OLD.logo_on_dark_url, OLD.logo_on_light_url, OLD.variant_source, OLD.verification, OLD.variants, OLD.brand_approval_reference, OLD.brand_approver, OLD.provenance_notes, OLD.logo_scale, OLD.backing) THEN NEW.status := 'pending'; END IF;
 IF NEW.status = 'approved' THEN
   IF (NEW.svg_markup = '' OR NEW.logo_path = '') AND NEW.original_url = '' AND NOT (NEW.variants ? 'original') THEN RAISE EXCEPTION 'Original artwork is required before approval'; END IF;
   IF NEW.official_source !~ '^https://' THEN RAISE EXCEPTION 'An official source is required before approval'; END IF;
   IF NEW.verification = 'verified' AND (NOT (NEW.variants ? 'original') OR NEW.brand_approval_reference = '' OR NEW.brand_approver = '') THEN
     RAISE EXCEPTION 'Verified official status needs a validated original upload and brand approval details'; END IF;
   NEW.approved_by := auth.uid(); NEW.approved_at := now();
 ELSE NEW.approved_by := NULL; NEW.approved_at := NULL;
 END IF;
 NEW.updated_at := now(); RETURN NEW;
END;
$$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: athlete_ai_insights; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.athlete_ai_insights (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    athlete_id uuid NOT NULL,
    insight_type text DEFAULT 'trend'::text NOT NULL,
    summary text NOT NULL,
    recommendation text,
    data_snapshot jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: athlete_bio_links; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.athlete_bio_links (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    athlete_id uuid NOT NULL,
    slug text NOT NULL,
    destination_app_url text,
    is_published boolean DEFAULT true NOT NULL,
    click_count integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: athlete_fan_apps; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.athlete_fan_apps (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    athlete_id uuid NOT NULL,
    slug text NOT NULL,
    app_name text,
    config jsonb DEFAULT '{}'::jsonb NOT NULL,
    is_published boolean DEFAULT false NOT NULL,
    view_count integer DEFAULT 0 NOT NULL,
    published_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: athlete_members; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.athlete_members (
    user_id uuid NOT NULL,
    athlete_id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: athlete_registry; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.athlete_registry (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    canonical_name text NOT NULL,
    athlete_id uuid,
    sport text,
    league text,
    team text,
    home_markets text[] DEFAULT '{}'::text[] NOT NULL,
    topics text[] DEFAULT '{}'::text[] NOT NULL,
    event_types text[] DEFAULT '{}'::text[] NOT NULL,
    photo_url text,
    relationship text DEFAULT 'unverified'::text NOT NULL,
    availability text DEFAULT 'unconfirmed'::text NOT NULL,
    needs_approval boolean DEFAULT true NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    source text DEFAULT ''::text NOT NULL,
    source_url text,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT athlete_registry_availability_check CHECK ((availability = ANY (ARRAY['unconfirmed'::text, 'available'::text, 'unavailable'::text]))),
    CONSTRAINT athlete_registry_relationship_check CHECK ((relationship = ANY (ARRAY['signed_partner'::text, 'creator'::text, 'investor'::text, 'featured'::text, 'unverified'::text])))
);


--
-- Name: athlete_registry_private; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.athlete_registry_private (
    registry_id uuid NOT NULL,
    conflict_categories text[] DEFAULT '{}'::text[] NOT NULL,
    exclusivity_notes text DEFAULT ''::text NOT NULL,
    manager_contact text DEFAULT ''::text NOT NULL,
    internal_notes text DEFAULT ''::text NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: athlete_themes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.athlete_themes (
    athlete_id uuid NOT NULL,
    template_id text DEFAULT 'default'::text NOT NULL,
    bg_solid text DEFAULT '#050505'::text NOT NULL,
    gradient_from text DEFAULT '#050505'::text NOT NULL,
    gradient_via text DEFAULT '#0b0b0d'::text NOT NULL,
    gradient_to text DEFAULT '#000000'::text NOT NULL,
    accent_color text DEFAULT '#e11d2a'::text NOT NULL,
    accent_hover text DEFAULT '#b8121f'::text NOT NULL,
    button_bg text DEFAULT '#e11d2a'::text NOT NULL,
    button_text text DEFAULT '#ffffff'::text NOT NULL,
    button_border_radius integer DEFAULT 12 NOT NULL,
    background_image text,
    logo_url text,
    tagline text,
    headline text,
    subheadline text,
    fan_app_name text,
    is_published boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: athletes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.athletes (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    profile_key text,
    full_name text NOT NULL,
    display_name text,
    sport text,
    sport_icon text,
    gender text,
    team_or_league text,
    competition_level text,
    league text,
    "position" text,
    bio_short text,
    profile_photo_url text,
    onboarding_completed boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: brand_identities; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.brand_identities (
    domain text NOT NULL,
    canonical_name text NOT NULL,
    logo_square text,
    logo_wordmark_light text,
    logo_wordmark_dark text,
    primary_color text DEFAULT '#E1261C'::text NOT NULL,
    secondary_color text,
    accent_color text,
    provenance text DEFAULT 'name-fallback'::text NOT NULL,
    verified boolean DEFAULT false NOT NULL,
    needs_review boolean DEFAULT true NOT NULL,
    synced_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by uuid,
    provider_metadata jsonb DEFAULT '{}'::jsonb NOT NULL
);


--
-- Name: COLUMN brand_identities.provider_metadata; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.brand_identities.provider_metadata IS 'Brand provider provenance, exact source domain, asset type/theme/format, palette source, last checked and version; no credentials or full provider responses.';


--
-- Name: brand_invites; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.brand_invites (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    org_id uuid NOT NULL,
    email text NOT NULL,
    invited_by uuid NOT NULL,
    accepted_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: brand_members; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.brand_members (
    org_id uuid NOT NULL,
    user_id uuid NOT NULL,
    role text DEFAULT 'member'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT brand_members_role_check CHECK ((role = ANY (ARRAY['owner'::text, 'member'::text])))
);


--
-- Name: brand_organizations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.brand_organizations (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    industry text DEFAULT ''::text NOT NULL,
    primary_color text DEFAULT '#E1261C'::text NOT NULL,
    goals text[] DEFAULT '{}'::text[] NOT NULL,
    markets text[] DEFAULT '{}'::text[] NOT NULL,
    budget_range text DEFAULT ''::text NOT NULL,
    created_by uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    domain text
);


--
-- Name: brand_proposal_activity; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.brand_proposal_activity (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    proposal_id uuid NOT NULL,
    actor uuid,
    from_status text,
    to_status text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: brand_proposals; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.brand_proposals (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    org_id uuid NOT NULL,
    created_by uuid NOT NULL,
    title text NOT NULL,
    status text DEFAULT 'draft'::text NOT NULL,
    source_event_id uuid,
    published_event_id uuid,
    athlete_ids uuid[] DEFAULT '{}'::uuid[] NOT NULL,
    athlete_names text[] DEFAULT '{}'::text[] NOT NULL,
    groups text[] DEFAULT '{}'::text[] NOT NULL,
    goals text[] DEFAULT '{}'::text[] NOT NULL,
    city text DEFAULT ''::text NOT NULL,
    start_date date,
    end_date date,
    budget_min integer,
    budget_max integer,
    tier text DEFAULT ''::text NOT NULL,
    deliverables text[] DEFAULT '{}'::text[] NOT NULL,
    brief text DEFAULT ''::text NOT NULL,
    concept jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT brand_proposal_status CHECK ((status = ANY (ARRAY['draft'::text, 'submitted'::text, 'in_review'::text, 'athlete_review'::text, 'athlete_approved'::text, 'proposal_sent'::text, 'negotiating'::text, 'contracted'::text, 'in_production'::text, 'approved_to_publish'::text, 'published'::text, 'completed'::text, 'declined'::text, 'withdrawn'::text])))
);


--
-- Name: brand_provider_assets; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.brand_provider_assets (
    domain text NOT NULL,
    provider jsonb NOT NULL,
    expires_at timestamp with time zone NOT NULL
);


--
-- Name: brand_shortlist; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.brand_shortlist (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    org_id uuid NOT NULL,
    user_id uuid NOT NULL,
    item_key text NOT NULL,
    label text DEFAULT ''::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: circle_community_posts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.circle_community_posts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    app_slug text NOT NULL,
    body text NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT circle_post_length CHECK (((char_length(body) >= 1) AND (char_length(body) <= 2000)))
);


--
-- Name: circle_event_approvals; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.circle_event_approvals (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    event_id uuid NOT NULL,
    kind text NOT NULL,
    decision text NOT NULL,
    note text,
    decided_by uuid DEFAULT auth.uid() NOT NULL,
    decided_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT circle_event_approvals_decision_check CHECK ((decision = ANY (ARRAY['approved'::text, 'rejected'::text, 'revision_requested'::text]))),
    CONSTRAINT circle_event_approvals_kind_check CHECK ((kind = ANY (ARRAY['athlete_participation'::text, 'sponsorship'::text, 'publishing'::text])))
);


--
-- Name: circle_event_rsvps; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.circle_event_rsvps (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    event_id uuid NOT NULL,
    user_id uuid DEFAULT auth.uid() NOT NULL,
    ticket_tier text DEFAULT 'General admission'::text NOT NULL,
    code text DEFAULT upper(substr(replace((gen_random_uuid())::text, '-'::text, ''::text), 1, 10)) NOT NULL,
    status text DEFAULT 'confirmed'::text NOT NULL,
    checked_in_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT circle_event_rsvps_status_check CHECK ((status = ANY (ARRAY['confirmed'::text, 'waitlist'::text, 'cancelled'::text])))
);


--
-- Name: circle_event_status_log; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.circle_event_status_log (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    event_id uuid NOT NULL,
    from_status text,
    to_status text NOT NULL,
    changed_by uuid,
    changed_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: circle_events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.circle_events (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    athlete_id uuid NOT NULL,
    created_by uuid DEFAULT auth.uid() NOT NULL,
    title text NOT NULL,
    event_type text DEFAULT 'athlete_hosted'::text NOT NULL,
    description text DEFAULT ''::text NOT NULL,
    venue text DEFAULT ''::text NOT NULL,
    city text DEFAULT ''::text NOT NULL,
    lat double precision,
    lng double precision,
    starts_at timestamp with time zone,
    ends_at timestamp with time zone,
    capacity integer,
    min_age integer,
    sponsorship_available boolean DEFAULT false NOT NULL,
    hero_image_url text,
    status text DEFAULT 'draft'::text NOT NULL,
    review_note text,
    published_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    hero_video_url text,
    ticket_tiers jsonb DEFAULT '[]'::jsonb NOT NULL,
    giveaways jsonb DEFAULT '[]'::jsonb NOT NULL,
    cohost_athlete_ids uuid[] DEFAULT '{}'::uuid[] NOT NULL,
    rsvp_required boolean DEFAULT true NOT NULL,
    page jsonb DEFAULT '{}'::jsonb NOT NULL,
    CONSTRAINT circle_events_capacity_check CHECK (((capacity IS NULL) OR (capacity > 0))),
    CONSTRAINT circle_events_event_type_check CHECK ((event_type = ANY (ARRAY['athlete_hosted'::text, 'partnership_available'::text, 'sponsored'::text, 'giveaway'::text, 'meet_greet'::text, 'watch_party'::text, 'community'::text, 'custom'::text]))),
    CONSTRAINT circle_events_min_age_check CHECK (((min_age IS NULL) OR ((min_age >= 0) AND (min_age <= 99)))),
    CONSTRAINT circle_events_status_check CHECK ((status = ANY (ARRAY['draft'::text, 'submitted'::text, 'under_review'::text, 'partnership_pending'::text, 'approved'::text, 'scheduled'::text, 'published'::text, 'completed'::text, 'archived'::text, 'rejected'::text, 'cancelled'::text, 'revision_requested'::text])))
);


--
-- Name: circle_members; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.circle_members (
    user_id uuid NOT NULL,
    app_slug text NOT NULL,
    onboarding_complete boolean DEFAULT false NOT NULL,
    interests jsonb DEFAULT '[]'::jsonb NOT NULL,
    saved_content jsonb DEFAULT '[]'::jsonb NOT NULL,
    watch_progress jsonb DEFAULT '{}'::jsonb NOT NULL,
    challenge_days jsonb DEFAULT '[]'::jsonb NOT NULL,
    goal text DEFAULT 'Mindset'::text NOT NULL,
    newsletter_opt_in boolean DEFAULT false NOT NULL,
    notifications_opt_in boolean DEFAULT false NOT NULL,
    analytics_opt_in boolean DEFAULT false NOT NULL,
    terms_accepted_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: circle_reports; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.circle_reports (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    post_id uuid NOT NULL,
    reason text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: fan_news_access; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.fan_news_access (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    app_slug text NOT NULL,
    country_code text NOT NULL,
    phone text NOT NULL,
    consented_at timestamp with time zone DEFAULT now() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT fan_news_access_app_slug_check CHECK ((((length(app_slug) >= 3) AND (length(app_slug) <= 40)) AND (app_slug ~ '^[a-z0-9-]+$'::text))),
    CONSTRAINT fan_news_access_country_code_check CHECK ((country_code ~ '^\+[1-9][0-9]{0,3}$'::text)),
    CONSTRAINT fan_news_access_phone_check CHECK ((phone ~ '^\+[1-9][0-9]{7,14}$'::text))
);


--
-- Name: instagram_account_stats; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.instagram_account_stats (
    ig_user_id text NOT NULL,
    username text,
    name text,
    biography text,
    profile_picture_url text,
    website text,
    followers_count bigint DEFAULT 0 NOT NULL,
    follows_count bigint DEFAULT 0 NOT NULL,
    media_count bigint DEFAULT 0 NOT NULL,
    reach bigint DEFAULT 0 NOT NULL,
    impressions bigint DEFAULT 0 NOT NULL,
    profile_views bigint DEFAULT 0 NOT NULL,
    last_synced_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: instagram_auth; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.instagram_auth (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    athlete_id uuid,
    ig_user_id text NOT NULL,
    username text,
    page_id text,
    page_name text,
    access_token text NOT NULL,
    token_expires_at timestamp with time zone,
    connected_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: instagram_media; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.instagram_media (
    media_id text NOT NULL,
    ig_user_id text NOT NULL,
    caption text,
    media_type text,
    media_product_type text,
    media_url text,
    thumbnail_url text,
    permalink text,
    like_count bigint DEFAULT 0 NOT NULL,
    comments_count bigint DEFAULT 0 NOT NULL,
    saved bigint DEFAULT 0 NOT NULL,
    reach bigint DEFAULT 0 NOT NULL,
    impressions bigint DEFAULT 0 NOT NULL,
    "timestamp" timestamp with time zone
);


--
-- Name: live_chat_messages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.live_chat_messages (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    session_id uuid NOT NULL,
    username text DEFAULT 'Fan'::text NOT NULL,
    body text NOT NULL,
    kind text DEFAULT 'chat'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT live_chat_body_len CHECK (((char_length(body) >= 1) AND (char_length(body) <= 300))),
    CONSTRAINT live_chat_messages_kind_check CHECK ((kind = ANY (ARRAY['chat'::text, 'reaction'::text])))
);


--
-- Name: live_sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.live_sessions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    athlete_id uuid,
    title text DEFAULT 'Live'::text NOT NULL,
    status text DEFAULT 'scheduled'::text NOT NULL,
    scheduled_at timestamp with time zone,
    started_at timestamp with time zone,
    ended_at timestamp with time zone,
    pinned_items jsonb DEFAULT '[]'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by uuid DEFAULT auth.uid(),
    CONSTRAINT live_sessions_status_check CHECK ((status = ANY (ARRAY['scheduled'::text, 'live'::text, 'ended'::text])))
);


--
-- Name: onboarding_state; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.onboarding_state (
    profile_key text NOT NULL,
    has_completed_onboarding boolean DEFAULT false NOT NULL,
    completed_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: platform_connections; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.platform_connections (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    athlete_id uuid,
    platform text NOT NULL,
    display_name text NOT NULL,
    handle text,
    connected boolean DEFAULT false NOT NULL,
    follower_count bigint,
    last_synced_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: platform_follower_snapshots; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.platform_follower_snapshots (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    athlete_id uuid,
    platform text NOT NULL,
    captured_on date DEFAULT CURRENT_DATE NOT NULL,
    follower_count bigint NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: profiles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.profiles (
    id uuid NOT NULL,
    display_name text DEFAULT ''::text NOT NULL,
    avatar_url text DEFAULT ''::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: sponsor_assets; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.sponsor_assets (
    id text NOT NULL,
    name text NOT NULL,
    primary_color text NOT NULL,
    text_color text DEFAULT '#FFFFFF'::text NOT NULL,
    accent_color text NOT NULL,
    svg_markup text DEFAULT ''::text NOT NULL,
    logo_path text DEFAULT ''::text NOT NULL,
    official_source text DEFAULT ''::text NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    approved_by uuid,
    approved_at timestamp with time zone,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    original_url text DEFAULT ''::text NOT NULL,
    logo_on_dark_svg text DEFAULT ''::text NOT NULL,
    logo_on_light_svg text DEFAULT ''::text NOT NULL,
    palette_status text DEFAULT 'supplied'::text NOT NULL,
    logo_on_dark_url text DEFAULT ''::text NOT NULL,
    logo_on_light_url text DEFAULT ''::text NOT NULL,
    variant_source text DEFAULT ''::text NOT NULL,
    verification text DEFAULT 'demo'::text NOT NULL,
    variants jsonb DEFAULT '{}'::jsonb NOT NULL,
    brand_approval_reference text DEFAULT ''::text NOT NULL,
    brand_approver text DEFAULT ''::text NOT NULL,
    provenance_notes text DEFAULT ''::text NOT NULL,
    logo_scale numeric DEFAULT 1 NOT NULL,
    backing text DEFAULT 'none'::text NOT NULL,
    CONSTRAINT sponsor_assets_accent_color_check CHECK ((accent_color ~ '^#[0-9A-Fa-f]{6}$'::text)),
    CONSTRAINT sponsor_assets_palette_status_check CHECK ((palette_status = ANY (ARRAY['supplied'::text, 'verified'::text]))),
    CONSTRAINT sponsor_assets_primary_color_check CHECK ((primary_color ~ '^#[0-9A-Fa-f]{6}$'::text)),
    CONSTRAINT sponsor_assets_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'approved'::text, 'retired'::text]))),
    CONSTRAINT sponsor_assets_text_color_check CHECK ((text_color ~ '^#[0-9A-Fa-f]{6}$'::text)),
    CONSTRAINT sponsor_backing_check CHECK ((backing = ANY (ARRAY['none'::text, 'gradient'::text]))),
    CONSTRAINT sponsor_scale_check CHECK (((logo_scale >= 0.6) AND (logo_scale <= 1.6))),
    CONSTRAINT sponsor_verification_check CHECK ((verification = ANY (ARRAY['demo'::text, 'verified'::text])))
);


--
-- Name: COLUMN sponsor_assets.palette_status; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.sponsor_assets.palette_status IS 'supplied = colors provided by PlayersOS, not verified against brand guidelines; verified = checked against official brand guidelines';


--
-- Name: user_roles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_roles (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    role public.app_role NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: youtube_auth; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.youtube_auth (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    athlete_id uuid,
    channel_id text NOT NULL,
    channel_title text,
    handle text,
    access_token text NOT NULL,
    refresh_token text,
    token_expires_at timestamp with time zone,
    connected_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: youtube_channel_stats; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.youtube_channel_stats (
    channel_id text NOT NULL,
    athlete_id uuid,
    title text,
    handle text,
    subscribers bigint DEFAULT 0 NOT NULL,
    total_views bigint DEFAULT 0 NOT NULL,
    total_videos bigint DEFAULT 0 NOT NULL,
    thumbnail_url text,
    last_synced_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: youtube_videos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.youtube_videos (
    video_id text NOT NULL,
    channel_id text NOT NULL,
    athlete_id uuid,
    title text,
    description text,
    thumbnail_url text,
    published_at timestamp with time zone,
    duration_seconds integer DEFAULT 0 NOT NULL,
    view_count bigint DEFAULT 0 NOT NULL,
    like_count bigint DEFAULT 0 NOT NULL,
    comment_count bigint DEFAULT 0 NOT NULL,
    last_synced_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: athlete_ai_insights athlete_ai_insights_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.athlete_ai_insights
    ADD CONSTRAINT athlete_ai_insights_pkey PRIMARY KEY (id);


--
-- Name: athlete_bio_links athlete_bio_links_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.athlete_bio_links
    ADD CONSTRAINT athlete_bio_links_pkey PRIMARY KEY (id);


--
-- Name: athlete_bio_links athlete_bio_links_slug_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.athlete_bio_links
    ADD CONSTRAINT athlete_bio_links_slug_key UNIQUE (slug);


--
-- Name: athlete_fan_apps athlete_fan_apps_athlete_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.athlete_fan_apps
    ADD CONSTRAINT athlete_fan_apps_athlete_id_key UNIQUE (athlete_id);


--
-- Name: athlete_fan_apps athlete_fan_apps_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.athlete_fan_apps
    ADD CONSTRAINT athlete_fan_apps_pkey PRIMARY KEY (id);


--
-- Name: athlete_fan_apps athlete_fan_apps_slug_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.athlete_fan_apps
    ADD CONSTRAINT athlete_fan_apps_slug_key UNIQUE (slug);


--
-- Name: athlete_members athlete_members_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.athlete_members
    ADD CONSTRAINT athlete_members_pkey PRIMARY KEY (user_id, athlete_id);


--
-- Name: athlete_registry athlete_registry_canonical_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.athlete_registry
    ADD CONSTRAINT athlete_registry_canonical_name_key UNIQUE (canonical_name);


--
-- Name: athlete_registry athlete_registry_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.athlete_registry
    ADD CONSTRAINT athlete_registry_pkey PRIMARY KEY (id);


--
-- Name: athlete_registry_private athlete_registry_private_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.athlete_registry_private
    ADD CONSTRAINT athlete_registry_private_pkey PRIMARY KEY (registry_id);


--
-- Name: athlete_themes athlete_themes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.athlete_themes
    ADD CONSTRAINT athlete_themes_pkey PRIMARY KEY (athlete_id);


--
-- Name: athletes athletes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.athletes
    ADD CONSTRAINT athletes_pkey PRIMARY KEY (id);


--
-- Name: athletes athletes_profile_key_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.athletes
    ADD CONSTRAINT athletes_profile_key_key UNIQUE (profile_key);


--
-- Name: brand_identities brand_identities_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.brand_identities
    ADD CONSTRAINT brand_identities_pkey PRIMARY KEY (domain);


--
-- Name: brand_invites brand_invites_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.brand_invites
    ADD CONSTRAINT brand_invites_pkey PRIMARY KEY (id);


--
-- Name: brand_members brand_members_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.brand_members
    ADD CONSTRAINT brand_members_pkey PRIMARY KEY (org_id, user_id);


--
-- Name: brand_organizations brand_organizations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.brand_organizations
    ADD CONSTRAINT brand_organizations_pkey PRIMARY KEY (id);


--
-- Name: brand_proposal_activity brand_proposal_activity_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.brand_proposal_activity
    ADD CONSTRAINT brand_proposal_activity_pkey PRIMARY KEY (id);


--
-- Name: brand_proposals brand_proposals_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.brand_proposals
    ADD CONSTRAINT brand_proposals_pkey PRIMARY KEY (id);


--
-- Name: brand_provider_assets brand_provider_assets_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.brand_provider_assets
    ADD CONSTRAINT brand_provider_assets_pkey PRIMARY KEY (domain);


--
-- Name: brand_shortlist brand_shortlist_org_id_item_key_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.brand_shortlist
    ADD CONSTRAINT brand_shortlist_org_id_item_key_key UNIQUE (org_id, item_key);


--
-- Name: brand_shortlist brand_shortlist_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.brand_shortlist
    ADD CONSTRAINT brand_shortlist_pkey PRIMARY KEY (id);


--
-- Name: circle_community_posts circle_community_posts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.circle_community_posts
    ADD CONSTRAINT circle_community_posts_pkey PRIMARY KEY (id);


--
-- Name: circle_event_approvals circle_event_approvals_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.circle_event_approvals
    ADD CONSTRAINT circle_event_approvals_pkey PRIMARY KEY (id);


--
-- Name: circle_event_rsvps circle_event_rsvps_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.circle_event_rsvps
    ADD CONSTRAINT circle_event_rsvps_code_key UNIQUE (code);


--
-- Name: circle_event_rsvps circle_event_rsvps_event_id_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.circle_event_rsvps
    ADD CONSTRAINT circle_event_rsvps_event_id_user_id_key UNIQUE (event_id, user_id);


--
-- Name: circle_event_rsvps circle_event_rsvps_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.circle_event_rsvps
    ADD CONSTRAINT circle_event_rsvps_pkey PRIMARY KEY (id);


--
-- Name: circle_event_status_log circle_event_status_log_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.circle_event_status_log
    ADD CONSTRAINT circle_event_status_log_pkey PRIMARY KEY (id);


--
-- Name: circle_events circle_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.circle_events
    ADD CONSTRAINT circle_events_pkey PRIMARY KEY (id);


--
-- Name: circle_members circle_members_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.circle_members
    ADD CONSTRAINT circle_members_pkey PRIMARY KEY (user_id, app_slug);


--
-- Name: circle_reports circle_reports_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.circle_reports
    ADD CONSTRAINT circle_reports_pkey PRIMARY KEY (id);


--
-- Name: fan_news_access fan_news_access_app_slug_phone_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fan_news_access
    ADD CONSTRAINT fan_news_access_app_slug_phone_key UNIQUE (app_slug, phone);


--
-- Name: fan_news_access fan_news_access_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fan_news_access
    ADD CONSTRAINT fan_news_access_pkey PRIMARY KEY (id);


--
-- Name: instagram_account_stats instagram_account_stats_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.instagram_account_stats
    ADD CONSTRAINT instagram_account_stats_pkey PRIMARY KEY (ig_user_id);


--
-- Name: instagram_auth instagram_auth_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.instagram_auth
    ADD CONSTRAINT instagram_auth_pkey PRIMARY KEY (id);


--
-- Name: instagram_media instagram_media_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.instagram_media
    ADD CONSTRAINT instagram_media_pkey PRIMARY KEY (media_id);


--
-- Name: live_chat_messages live_chat_messages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.live_chat_messages
    ADD CONSTRAINT live_chat_messages_pkey PRIMARY KEY (id);


--
-- Name: live_sessions live_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.live_sessions
    ADD CONSTRAINT live_sessions_pkey PRIMARY KEY (id);


--
-- Name: onboarding_state onboarding_state_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.onboarding_state
    ADD CONSTRAINT onboarding_state_pkey PRIMARY KEY (profile_key);


--
-- Name: platform_connections platform_connections_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.platform_connections
    ADD CONSTRAINT platform_connections_pkey PRIMARY KEY (id);


--
-- Name: platform_follower_snapshots platform_follower_snapshots_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.platform_follower_snapshots
    ADD CONSTRAINT platform_follower_snapshots_pkey PRIMARY KEY (id);


--
-- Name: profiles profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.profiles
    ADD CONSTRAINT profiles_pkey PRIMARY KEY (id);


--
-- Name: sponsor_assets sponsor_assets_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sponsor_assets
    ADD CONSTRAINT sponsor_assets_pkey PRIMARY KEY (id);


--
-- Name: user_roles user_roles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_roles
    ADD CONSTRAINT user_roles_pkey PRIMARY KEY (id);


--
-- Name: user_roles user_roles_user_id_role_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_roles
    ADD CONSTRAINT user_roles_user_id_role_key UNIQUE (user_id, role);


--
-- Name: youtube_auth youtube_auth_channel_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.youtube_auth
    ADD CONSTRAINT youtube_auth_channel_id_key UNIQUE (channel_id);


--
-- Name: youtube_auth youtube_auth_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.youtube_auth
    ADD CONSTRAINT youtube_auth_pkey PRIMARY KEY (id);


--
-- Name: youtube_channel_stats youtube_channel_stats_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.youtube_channel_stats
    ADD CONSTRAINT youtube_channel_stats_pkey PRIMARY KEY (channel_id);


--
-- Name: youtube_videos youtube_videos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.youtube_videos
    ADD CONSTRAINT youtube_videos_pkey PRIMARY KEY (video_id);


--
-- Name: athlete_ai_insights_athlete_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX athlete_ai_insights_athlete_idx ON public.athlete_ai_insights USING btree (athlete_id, created_at DESC);


--
-- Name: athlete_bio_links_athlete_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX athlete_bio_links_athlete_idx ON public.athlete_bio_links USING btree (athlete_id);


--
-- Name: athlete_fan_apps_athlete_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX athlete_fan_apps_athlete_id_idx ON public.athlete_fan_apps USING btree (athlete_id);


--
-- Name: athlete_registry_athlete_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX athlete_registry_athlete_id_idx ON public.athlete_registry USING btree (athlete_id);


--
-- Name: instagram_media_user_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX instagram_media_user_idx ON public.instagram_media USING btree (ig_user_id, "timestamp" DESC);


--
-- Name: live_chat_session_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX live_chat_session_idx ON public.live_chat_messages USING btree (session_id, created_at DESC);


--
-- Name: live_sessions_athlete_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX live_sessions_athlete_idx ON public.live_sessions USING btree (athlete_id, created_at DESC);


--
-- Name: platform_connections_athlete_platform_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX platform_connections_athlete_platform_key ON public.platform_connections USING btree (COALESCE(athlete_id, '00000000-0000-0000-0000-000000000000'::uuid), platform);


--
-- Name: youtube_videos_channel_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX youtube_videos_channel_idx ON public.youtube_videos USING btree (channel_id, published_at DESC);


--
-- Name: athlete_bio_links athlete_bio_links_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER athlete_bio_links_updated_at BEFORE UPDATE ON public.athlete_bio_links FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: athlete_registry_private athlete_registry_private_updated; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER athlete_registry_private_updated BEFORE UPDATE ON public.athlete_registry_private FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: athlete_registry athlete_registry_updated; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER athlete_registry_updated BEFORE UPDATE ON public.athlete_registry FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: athlete_themes athlete_themes_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER athlete_themes_updated_at BEFORE UPDATE ON public.athlete_themes FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: athletes athletes_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER athletes_updated_at BEFORE UPDATE ON public.athletes FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: brand_organizations brand_org_add_owner; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER brand_org_add_owner AFTER INSERT ON public.brand_organizations FOR EACH ROW EXECUTE FUNCTION public.brand_org_add_owner();


--
-- Name: brand_proposals brand_proposal_guard; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER brand_proposal_guard BEFORE UPDATE ON public.brand_proposals FOR EACH ROW EXECUTE FUNCTION public.brand_proposal_guard();


--
-- Name: brand_proposals brand_proposal_log; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER brand_proposal_log AFTER INSERT OR UPDATE ON public.brand_proposals FOR EACH ROW EXECUTE FUNCTION public.brand_proposal_log();


--
-- Name: circle_events circle_events_publish_stamp; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER circle_events_publish_stamp BEFORE INSERT OR UPDATE ON public.circle_events FOR EACH ROW EXECUTE FUNCTION public.stamp_circle_event_publish();


--
-- Name: circle_events circle_events_status_log; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER circle_events_status_log AFTER INSERT OR UPDATE ON public.circle_events FOR EACH ROW EXECUTE FUNCTION public.log_circle_event_status();


--
-- Name: circle_events circle_events_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER circle_events_updated_at BEFORE UPDATE ON public.circle_events FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: circle_event_rsvps circle_rsvp_capacity; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER circle_rsvp_capacity BEFORE INSERT ON public.circle_event_rsvps FOR EACH ROW EXECUTE FUNCTION public.circle_rsvp_capacity();


--
-- Name: circle_event_rsvps circle_rsvp_promote; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER circle_rsvp_promote AFTER UPDATE ON public.circle_event_rsvps FOR EACH ROW EXECUTE FUNCTION public.circle_rsvp_promote();


--
-- Name: fan_news_access fan_news_access_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER fan_news_access_updated_at BEFORE UPDATE ON public.fan_news_access FOR EACH ROW EXECUTE FUNCTION public.set_fan_news_access_updated_at();


--
-- Name: live_sessions live_sessions_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER live_sessions_updated_at BEFORE UPDATE ON public.live_sessions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: onboarding_state onboarding_state_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER onboarding_state_updated_at BEFORE UPDATE ON public.onboarding_state FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: athlete_fan_apps set_athlete_fan_apps_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_athlete_fan_apps_updated_at BEFORE UPDATE ON public.athlete_fan_apps FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: sponsor_assets sponsor_approval; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER sponsor_approval BEFORE INSERT OR UPDATE ON public.sponsor_assets FOR EACH ROW EXECUTE FUNCTION public.stamp_sponsor_approval();


--
-- Name: athlete_ai_insights athlete_ai_insights_athlete_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.athlete_ai_insights
    ADD CONSTRAINT athlete_ai_insights_athlete_id_fkey FOREIGN KEY (athlete_id) REFERENCES public.athletes(id) ON DELETE CASCADE;


--
-- Name: athlete_bio_links athlete_bio_links_athlete_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.athlete_bio_links
    ADD CONSTRAINT athlete_bio_links_athlete_id_fkey FOREIGN KEY (athlete_id) REFERENCES public.athletes(id) ON DELETE CASCADE;


--
-- Name: athlete_fan_apps athlete_fan_apps_athlete_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.athlete_fan_apps
    ADD CONSTRAINT athlete_fan_apps_athlete_id_fkey FOREIGN KEY (athlete_id) REFERENCES public.athletes(id) ON DELETE CASCADE;


--
-- Name: athlete_members athlete_members_athlete_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.athlete_members
    ADD CONSTRAINT athlete_members_athlete_id_fkey FOREIGN KEY (athlete_id) REFERENCES public.athletes(id) ON DELETE CASCADE;


--
-- Name: athlete_registry athlete_registry_athlete_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.athlete_registry
    ADD CONSTRAINT athlete_registry_athlete_id_fkey FOREIGN KEY (athlete_id) REFERENCES public.athletes(id) ON DELETE SET NULL;


--
-- Name: athlete_registry_private athlete_registry_private_registry_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.athlete_registry_private
    ADD CONSTRAINT athlete_registry_private_registry_id_fkey FOREIGN KEY (registry_id) REFERENCES public.athlete_registry(id) ON DELETE CASCADE;


--
-- Name: athlete_themes athlete_themes_athlete_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.athlete_themes
    ADD CONSTRAINT athlete_themes_athlete_id_fkey FOREIGN KEY (athlete_id) REFERENCES public.athletes(id) ON DELETE CASCADE;


--
-- Name: brand_invites brand_invites_org_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.brand_invites
    ADD CONSTRAINT brand_invites_org_id_fkey FOREIGN KEY (org_id) REFERENCES public.brand_organizations(id) ON DELETE CASCADE;


--
-- Name: brand_members brand_members_org_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.brand_members
    ADD CONSTRAINT brand_members_org_id_fkey FOREIGN KEY (org_id) REFERENCES public.brand_organizations(id) ON DELETE CASCADE;


--
-- Name: brand_proposal_activity brand_proposal_activity_proposal_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.brand_proposal_activity
    ADD CONSTRAINT brand_proposal_activity_proposal_id_fkey FOREIGN KEY (proposal_id) REFERENCES public.brand_proposals(id) ON DELETE CASCADE;


--
-- Name: brand_proposals brand_proposals_org_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.brand_proposals
    ADD CONSTRAINT brand_proposals_org_id_fkey FOREIGN KEY (org_id) REFERENCES public.brand_organizations(id) ON DELETE CASCADE;


--
-- Name: brand_proposals brand_proposals_published_event_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.brand_proposals
    ADD CONSTRAINT brand_proposals_published_event_id_fkey FOREIGN KEY (published_event_id) REFERENCES public.circle_events(id) ON DELETE SET NULL;


--
-- Name: brand_proposals brand_proposals_source_event_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.brand_proposals
    ADD CONSTRAINT brand_proposals_source_event_id_fkey FOREIGN KEY (source_event_id) REFERENCES public.circle_events(id) ON DELETE SET NULL;


--
-- Name: brand_shortlist brand_shortlist_org_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.brand_shortlist
    ADD CONSTRAINT brand_shortlist_org_id_fkey FOREIGN KEY (org_id) REFERENCES public.brand_organizations(id) ON DELETE CASCADE;


--
-- Name: circle_community_posts circle_community_posts_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.circle_community_posts
    ADD CONSTRAINT circle_community_posts_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: circle_event_approvals circle_event_approvals_event_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.circle_event_approvals
    ADD CONSTRAINT circle_event_approvals_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.circle_events(id) ON DELETE CASCADE;


--
-- Name: circle_event_rsvps circle_event_rsvps_event_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.circle_event_rsvps
    ADD CONSTRAINT circle_event_rsvps_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.circle_events(id) ON DELETE CASCADE;


--
-- Name: circle_event_status_log circle_event_status_log_event_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.circle_event_status_log
    ADD CONSTRAINT circle_event_status_log_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.circle_events(id) ON DELETE CASCADE;


--
-- Name: circle_events circle_events_athlete_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.circle_events
    ADD CONSTRAINT circle_events_athlete_id_fkey FOREIGN KEY (athlete_id) REFERENCES public.athletes(id) ON DELETE CASCADE;


--
-- Name: circle_members circle_members_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.circle_members
    ADD CONSTRAINT circle_members_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: circle_reports circle_reports_post_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.circle_reports
    ADD CONSTRAINT circle_reports_post_id_fkey FOREIGN KEY (post_id) REFERENCES public.circle_community_posts(id) ON DELETE CASCADE;


--
-- Name: circle_reports circle_reports_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.circle_reports
    ADD CONSTRAINT circle_reports_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: instagram_auth instagram_auth_athlete_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.instagram_auth
    ADD CONSTRAINT instagram_auth_athlete_id_fkey FOREIGN KEY (athlete_id) REFERENCES public.athletes(id) ON DELETE CASCADE;


--
-- Name: live_chat_messages live_chat_messages_session_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.live_chat_messages
    ADD CONSTRAINT live_chat_messages_session_id_fkey FOREIGN KEY (session_id) REFERENCES public.live_sessions(id) ON DELETE CASCADE;


--
-- Name: live_sessions live_sessions_athlete_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.live_sessions
    ADD CONSTRAINT live_sessions_athlete_id_fkey FOREIGN KEY (athlete_id) REFERENCES public.athletes(id) ON DELETE CASCADE;


--
-- Name: profiles profiles_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.profiles
    ADD CONSTRAINT profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: user_roles user_roles_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_roles
    ADD CONSTRAINT user_roles_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: youtube_auth youtube_auth_athlete_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.youtube_auth
    ADD CONSTRAINT youtube_auth_athlete_id_fkey FOREIGN KEY (athlete_id) REFERENCES public.athletes(id) ON DELETE CASCADE;


--
-- Name: youtube_channel_stats youtube_channel_stats_athlete_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.youtube_channel_stats
    ADD CONSTRAINT youtube_channel_stats_athlete_id_fkey FOREIGN KEY (athlete_id) REFERENCES public.athletes(id) ON DELETE CASCADE;


--
-- Name: youtube_videos youtube_videos_athlete_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.youtube_videos
    ADD CONSTRAINT youtube_videos_athlete_id_fkey FOREIGN KEY (athlete_id) REFERENCES public.athletes(id) ON DELETE CASCADE;


--
-- Name: brand_members Admins add members; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins add members" ON public.brand_members FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: circle_event_approvals Admins and event athletes read approvals; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins and event athletes read approvals" ON public.circle_event_approvals FOR SELECT TO authenticated USING ((public.has_role(auth.uid(), 'admin'::public.app_role) OR (EXISTS ( SELECT 1
   FROM public.circle_events e
  WHERE ((e.id = circle_event_approvals.event_id) AND public.manages_athlete(auth.uid(), e.athlete_id))))));


--
-- Name: circle_event_status_log Admins and event athletes read log; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins and event athletes read log" ON public.circle_event_status_log FOR SELECT TO authenticated USING ((public.has_role(auth.uid(), 'admin'::public.app_role) OR (EXISTS ( SELECT 1
   FROM public.circle_events e
  WHERE ((e.id = circle_event_status_log.event_id) AND public.manages_athlete(auth.uid(), e.athlete_id))))));


--
-- Name: user_roles Admins assign roles; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins assign roles" ON public.user_roles FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: brand_identities Admins delete brand identities; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins delete brand identities" ON public.brand_identities FOR DELETE TO authenticated USING (( SELECT public.has_role(( SELECT auth.uid() AS uid), 'admin'::public.app_role) AS has_role));


--
-- Name: circle_events Admins delete events; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins delete events" ON public.circle_events FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: athlete_registry_private Admins delete private registry; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins delete private registry" ON public.athlete_registry_private FOR DELETE TO authenticated USING (( SELECT public.has_role(( SELECT auth.uid() AS uid), 'admin'::public.app_role) AS has_role));


--
-- Name: brand_provider_assets Admins delete public brand artwork; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins delete public brand artwork" ON public.brand_provider_assets FOR DELETE TO authenticated USING (( SELECT public.has_role(( SELECT auth.uid() AS uid), 'admin'::public.app_role) AS has_role));


--
-- Name: athlete_registry Admins delete registry; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins delete registry" ON public.athlete_registry FOR DELETE TO authenticated USING (( SELECT public.has_role(( SELECT auth.uid() AS uid), 'admin'::public.app_role) AS has_role));


--
-- Name: circle_events Admins edit events; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins edit events" ON public.circle_events FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: brand_identities Admins insert brand identities; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins insert brand identities" ON public.brand_identities FOR INSERT TO authenticated WITH CHECK (( SELECT public.has_role(( SELECT auth.uid() AS uid), 'admin'::public.app_role) AS has_role));


--
-- Name: athlete_registry_private Admins insert private registry; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins insert private registry" ON public.athlete_registry_private FOR INSERT TO authenticated WITH CHECK (( SELECT public.has_role(( SELECT auth.uid() AS uid), 'admin'::public.app_role) AS has_role));


--
-- Name: brand_provider_assets Admins insert public brand artwork; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins insert public brand artwork" ON public.brand_provider_assets FOR INSERT TO authenticated WITH CHECK (( SELECT public.has_role(( SELECT auth.uid() AS uid), 'admin'::public.app_role) AS has_role));


--
-- Name: athlete_registry Admins insert registry; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins insert registry" ON public.athlete_registry FOR INSERT TO authenticated WITH CHECK (( SELECT public.has_role(( SELECT auth.uid() AS uid), 'admin'::public.app_role) AS has_role));


--
-- Name: athlete_members Admins link athletes; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins link athletes" ON public.athlete_members FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: athlete_registry_private Admins read private registry; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins read private registry" ON public.athlete_registry_private FOR SELECT TO authenticated USING (( SELECT public.has_role(( SELECT auth.uid() AS uid), 'admin'::public.app_role) AS has_role));


--
-- Name: circle_event_approvals Admins record approvals; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins record approvals" ON public.circle_event_approvals FOR INSERT TO authenticated WITH CHECK ((public.has_role(auth.uid(), 'admin'::public.app_role) AND (decided_by = auth.uid())));


--
-- Name: user_roles Admins remove roles; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins remove roles" ON public.user_roles FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: circle_events Admins see all events; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins see all events" ON public.circle_events FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: athlete_members Admins unlink athletes; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins unlink athletes" ON public.athlete_members FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: brand_identities Admins update brand identities; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins update brand identities" ON public.brand_identities FOR UPDATE TO authenticated USING (( SELECT public.has_role(( SELECT auth.uid() AS uid), 'admin'::public.app_role) AS has_role)) WITH CHECK (( SELECT public.has_role(( SELECT auth.uid() AS uid), 'admin'::public.app_role) AS has_role));


--
-- Name: athlete_registry_private Admins update private registry; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins update private registry" ON public.athlete_registry_private FOR UPDATE TO authenticated USING (( SELECT public.has_role(( SELECT auth.uid() AS uid), 'admin'::public.app_role) AS has_role)) WITH CHECK (( SELECT public.has_role(( SELECT auth.uid() AS uid), 'admin'::public.app_role) AS has_role));


--
-- Name: brand_provider_assets Admins update public brand artwork; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins update public brand artwork" ON public.brand_provider_assets FOR UPDATE TO authenticated USING (( SELECT public.has_role(( SELECT auth.uid() AS uid), 'admin'::public.app_role) AS has_role)) WITH CHECK (( SELECT public.has_role(( SELECT auth.uid() AS uid), 'admin'::public.app_role) AS has_role));


--
-- Name: athlete_registry Admins update registry; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins update registry" ON public.athlete_registry FOR UPDATE TO authenticated USING (( SELECT public.has_role(( SELECT auth.uid() AS uid), 'admin'::public.app_role) AS has_role)) WITH CHECK (( SELECT public.has_role(( SELECT auth.uid() AS uid), 'admin'::public.app_role) AS has_role));


--
-- Name: platform_connections Anyone can read the shared connector catalog; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Anyone can read the shared connector catalog" ON public.platform_connections FOR SELECT TO authenticated, anon USING ((athlete_id IS NULL));


--
-- Name: circle_events Anyone sees published events; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Anyone sees published events" ON public.circle_events FOR SELECT TO authenticated, anon USING ((status = 'published'::text));


--
-- Name: athletes App can read athletes; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "App can read athletes" ON public.athletes FOR SELECT TO authenticated, anon USING (true);


--
-- Name: athlete_bio_links App can read bio links; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "App can read bio links" ON public.athlete_bio_links FOR SELECT TO authenticated, anon USING (true);


--
-- Name: athlete_themes App can read themes; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "App can read themes" ON public.athlete_themes FOR SELECT TO authenticated, anon USING (true);


--
-- Name: platform_connections Athletes can delete their own connections; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Athletes can delete their own connections" ON public.platform_connections FOR DELETE TO authenticated USING ((auth.uid() = athlete_id));


--
-- Name: platform_follower_snapshots Athletes can delete their own follower snapshots; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Athletes can delete their own follower snapshots" ON public.platform_follower_snapshots FOR DELETE TO authenticated USING ((auth.uid() = athlete_id));


--
-- Name: platform_connections Athletes can insert their own connections; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Athletes can insert their own connections" ON public.platform_connections FOR INSERT TO authenticated WITH CHECK ((auth.uid() = athlete_id));


--
-- Name: platform_follower_snapshots Athletes can insert their own follower snapshots; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Athletes can insert their own follower snapshots" ON public.platform_follower_snapshots FOR INSERT TO authenticated WITH CHECK ((auth.uid() = athlete_id));


--
-- Name: platform_connections Athletes can read their own connections; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Athletes can read their own connections" ON public.platform_connections FOR SELECT TO authenticated USING ((auth.uid() = athlete_id));


--
-- Name: platform_follower_snapshots Athletes can read their own follower snapshots; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Athletes can read their own follower snapshots" ON public.platform_follower_snapshots FOR SELECT TO authenticated USING ((auth.uid() = athlete_id));


--
-- Name: platform_connections Athletes can update their own connections; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Athletes can update their own connections" ON public.platform_connections FOR UPDATE TO authenticated USING ((auth.uid() = athlete_id)) WITH CHECK ((auth.uid() = athlete_id));


--
-- Name: platform_follower_snapshots Athletes can update their own follower snapshots; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Athletes can update their own follower snapshots" ON public.platform_follower_snapshots FOR UPDATE TO authenticated USING ((auth.uid() = athlete_id)) WITH CHECK ((auth.uid() = athlete_id));


--
-- Name: circle_events Athletes create drafts; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Athletes create drafts" ON public.circle_events FOR INSERT TO authenticated WITH CHECK (((public.manages_athlete(auth.uid(), athlete_id) AND (status = ANY (ARRAY['draft'::text, 'submitted'::text])) AND (created_by = auth.uid())) OR public.has_role(auth.uid(), 'admin'::public.app_role)));


--
-- Name: circle_events Athletes delete own drafts; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Athletes delete own drafts" ON public.circle_events FOR DELETE TO authenticated USING ((public.manages_athlete(auth.uid(), athlete_id) AND (status = 'draft'::text)));


--
-- Name: circle_events Athletes edit own editable events; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Athletes edit own editable events" ON public.circle_events FOR UPDATE TO authenticated USING ((public.manages_athlete(auth.uid(), athlete_id) AND (status = ANY (ARRAY['draft'::text, 'revision_requested'::text, 'rejected'::text])))) WITH CHECK ((public.manages_athlete(auth.uid(), athlete_id) AND (status = ANY (ARRAY['draft'::text, 'submitted'::text]))));


--
-- Name: circle_events Athletes see own events; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Athletes see own events" ON public.circle_events FOR SELECT TO authenticated USING (public.manages_athlete(auth.uid(), athlete_id));


--
-- Name: athlete_registry Brand members and admins read registry; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Brand members and admins read registry" ON public.athlete_registry FOR SELECT TO authenticated USING ((( SELECT public.has_role(( SELECT auth.uid() AS uid), 'admin'::public.app_role) AS has_role) OR (EXISTS ( SELECT 1
   FROM public.brand_members bm
  WHERE (bm.user_id = ( SELECT auth.uid() AS uid))))));


--
-- Name: circle_community_posts Circle delete own post; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Circle delete own post" ON public.circle_community_posts FOR DELETE TO authenticated USING ((user_id = auth.uid()));


--
-- Name: circle_members Circle members own rows; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Circle members own rows" ON public.circle_members TO authenticated USING ((user_id = auth.uid())) WITH CHECK ((user_id = auth.uid()));


--
-- Name: circle_reports Circle own reports; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Circle own reports" ON public.circle_reports FOR SELECT TO authenticated USING ((user_id = auth.uid()));


--
-- Name: circle_community_posts Circle read approved or own; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Circle read approved or own" ON public.circle_community_posts FOR SELECT TO authenticated USING (((status = 'approved'::text) OR (user_id = auth.uid())));


--
-- Name: circle_reports Circle report own identity; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Circle report own identity" ON public.circle_reports FOR INSERT TO authenticated WITH CHECK ((user_id = auth.uid()));


--
-- Name: circle_community_posts Circle submit pending own; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Circle submit pending own" ON public.circle_community_posts FOR INSERT TO authenticated WITH CHECK (((user_id = auth.uid()) AND (status = 'pending'::text)));


--
-- Name: circle_events Creators delete own events; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Creators delete own events" ON public.circle_events FOR DELETE TO authenticated USING ((created_by = auth.uid()));


--
-- Name: circle_events Creators edit own events; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Creators edit own events" ON public.circle_events FOR UPDATE TO authenticated USING ((created_by = auth.uid())) WITH CHECK ((created_by = auth.uid()));


--
-- Name: circle_events Creators see own events; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Creators see own events" ON public.circle_events FOR SELECT TO authenticated USING ((created_by = auth.uid()));


--
-- Name: circle_event_rsvps Fans RSVP to published events; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Fans RSVP to published events" ON public.circle_event_rsvps FOR INSERT TO authenticated WITH CHECK (((user_id = auth.uid()) AND (checked_in_at IS NULL) AND (EXISTS ( SELECT 1
   FROM public.circle_events e
  WHERE ((e.id = circle_event_rsvps.event_id) AND (e.status = 'published'::text))))));


--
-- Name: circle_event_rsvps Fans cancel own ticket; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Fans cancel own ticket" ON public.circle_event_rsvps FOR UPDATE TO authenticated USING (((user_id = auth.uid()) AND (checked_in_at IS NULL))) WITH CHECK (((user_id = auth.uid()) AND (status = 'cancelled'::text) AND (checked_in_at IS NULL)));


--
-- Name: circle_event_rsvps Fans read own tickets; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Fans read own tickets" ON public.circle_event_rsvps FOR SELECT TO authenticated USING ((user_id = auth.uid()));


--
-- Name: circle_event_rsvps Hosts read guest list; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Hosts read guest list" ON public.circle_event_rsvps FOR SELECT TO authenticated USING ((public.has_role(auth.uid(), 'admin'::public.app_role) OR (EXISTS ( SELECT 1
   FROM public.circle_events e
  WHERE ((e.id = circle_event_rsvps.event_id) AND public.manages_athlete(auth.uid(), e.athlete_id))))));


--
-- Name: athlete_bio_links Managers can insert bio links; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Managers can insert bio links" ON public.athlete_bio_links FOR INSERT TO authenticated WITH CHECK ((public.has_role(auth.uid(), 'admin'::public.app_role) OR public.manages_athlete(auth.uid(), athlete_id)));


--
-- Name: athlete_themes Managers can insert themes; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Managers can insert themes" ON public.athlete_themes FOR INSERT TO authenticated WITH CHECK ((public.has_role(auth.uid(), 'admin'::public.app_role) OR public.manages_athlete(auth.uid(), athlete_id)));


--
-- Name: athletes Managers can update athletes; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Managers can update athletes" ON public.athletes FOR UPDATE TO authenticated USING ((public.has_role(auth.uid(), 'admin'::public.app_role) OR public.manages_athlete(auth.uid(), id))) WITH CHECK ((public.has_role(auth.uid(), 'admin'::public.app_role) OR public.manages_athlete(auth.uid(), id)));


--
-- Name: athlete_bio_links Managers can update bio links; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Managers can update bio links" ON public.athlete_bio_links FOR UPDATE TO authenticated USING ((public.has_role(auth.uid(), 'admin'::public.app_role) OR public.manages_athlete(auth.uid(), athlete_id))) WITH CHECK ((public.has_role(auth.uid(), 'admin'::public.app_role) OR public.manages_athlete(auth.uid(), athlete_id)));


--
-- Name: athlete_themes Managers can update themes; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Managers can update themes" ON public.athlete_themes FOR UPDATE TO authenticated USING ((public.has_role(auth.uid(), 'admin'::public.app_role) OR public.manages_athlete(auth.uid(), athlete_id))) WITH CHECK ((public.has_role(auth.uid(), 'admin'::public.app_role) OR public.manages_athlete(auth.uid(), athlete_id)));


--
-- Name: brand_shortlist Members add to shortlist; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Members add to shortlist" ON public.brand_shortlist FOR INSERT TO authenticated WITH CHECK (((user_id = auth.uid()) AND public.is_brand_member(auth.uid(), org_id)));


--
-- Name: brand_proposals Members delete drafts; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Members delete drafts" ON public.brand_proposals FOR DELETE TO authenticated USING (((status = 'draft'::text) AND public.is_brand_member(auth.uid(), org_id)));


--
-- Name: brand_proposals Members draft proposals; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Members draft proposals" ON public.brand_proposals FOR INSERT TO authenticated WITH CHECK (((created_by = auth.uid()) AND (status = 'draft'::text) AND public.is_brand_member(auth.uid(), org_id)));


--
-- Name: brand_shortlist Members manage shortlist; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Members manage shortlist" ON public.brand_shortlist FOR SELECT TO authenticated USING (public.is_brand_member(auth.uid(), org_id));


--
-- Name: brand_identities Members read own brand identity; admins read all; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Members read own brand identity; admins read all" ON public.brand_identities FOR SELECT TO authenticated USING ((( SELECT public.has_role(( SELECT auth.uid() AS uid), 'admin'::public.app_role) AS has_role) OR (domain IN ( SELECT o.domain
   FROM (public.brand_organizations o
     JOIN public.brand_members m ON ((m.org_id = o.id)))
  WHERE (m.user_id = ( SELECT auth.uid() AS uid))))));


--
-- Name: brand_members Members read teammates; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Members read teammates" ON public.brand_members FOR SELECT TO authenticated USING ((public.is_brand_member(auth.uid(), org_id) OR public.has_role(auth.uid(), 'admin'::public.app_role)));


--
-- Name: brand_organizations Members read their org; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Members read their org" ON public.brand_organizations FOR SELECT TO authenticated USING ((public.is_brand_member(auth.uid(), id) OR public.has_role(auth.uid(), 'admin'::public.app_role)));


--
-- Name: brand_shortlist Members remove from shortlist; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Members remove from shortlist" ON public.brand_shortlist FOR DELETE TO authenticated USING (public.is_brand_member(auth.uid(), org_id));


--
-- Name: brand_proposals Org, admins and athlete managers read proposals; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Org, admins and athlete managers read proposals" ON public.brand_proposals FOR SELECT TO authenticated USING ((public.is_brand_member(auth.uid(), org_id) OR public.has_role(auth.uid(), 'admin'::public.app_role) OR ((status <> ALL (ARRAY['draft'::text, 'submitted'::text, 'in_review'::text, 'withdrawn'::text])) AND public.manages_any_athlete(auth.uid(), athlete_ids))));


--
-- Name: brand_proposals Org, admins and managers update proposals; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Org, admins and managers update proposals" ON public.brand_proposals FOR UPDATE TO authenticated USING ((public.is_brand_member(auth.uid(), org_id) OR public.has_role(auth.uid(), 'admin'::public.app_role) OR public.manages_any_athlete(auth.uid(), athlete_ids))) WITH CHECK ((public.is_brand_member(auth.uid(), org_id) OR public.has_role(auth.uid(), 'admin'::public.app_role) OR public.manages_any_athlete(auth.uid(), athlete_ids)));


--
-- Name: brand_invites Owners and invitees read invites; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Owners and invitees read invites" ON public.brand_invites FOR SELECT TO authenticated USING ((public.is_brand_member(auth.uid(), org_id, true) OR public.has_role(auth.uid(), 'admin'::public.app_role) OR (lower(email) = lower(COALESCE((auth.jwt() ->> 'email'::text), ''::text)))));


--
-- Name: brand_invites Owners invite; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Owners invite" ON public.brand_invites FOR INSERT TO authenticated WITH CHECK (((invited_by = auth.uid()) AND (public.is_brand_member(auth.uid(), org_id, true) OR public.has_role(auth.uid(), 'admin'::public.app_role))));


--
-- Name: brand_members Owners remove members; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Owners remove members" ON public.brand_members FOR DELETE TO authenticated USING ((public.is_brand_member(auth.uid(), org_id, true) OR public.has_role(auth.uid(), 'admin'::public.app_role)));


--
-- Name: brand_invites Owners revoke invites; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Owners revoke invites" ON public.brand_invites FOR DELETE TO authenticated USING ((public.is_brand_member(auth.uid(), org_id, true) OR public.has_role(auth.uid(), 'admin'::public.app_role)));


--
-- Name: brand_organizations Owners update their org; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Owners update their org" ON public.brand_organizations FOR UPDATE TO authenticated USING ((public.is_brand_member(auth.uid(), id, true) OR public.has_role(auth.uid(), 'admin'::public.app_role))) WITH CHECK ((public.is_brand_member(auth.uid(), id, true) OR public.has_role(auth.uid(), 'admin'::public.app_role)));


--
-- Name: profiles Profiles own insert; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Profiles own insert" ON public.profiles FOR INSERT TO authenticated WITH CHECK ((id = auth.uid()));


--
-- Name: profiles Profiles own read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Profiles own read" ON public.profiles FOR SELECT TO authenticated USING ((id = auth.uid()));


--
-- Name: profiles Profiles own update; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Profiles own update" ON public.profiles FOR UPDATE TO authenticated USING ((id = auth.uid())) WITH CHECK ((id = auth.uid()));


--
-- Name: athlete_fan_apps Published fan apps are readable by anyone; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Published fan apps are readable by anyone" ON public.athlete_fan_apps FOR SELECT USING ((is_published = true));


--
-- Name: athlete_members Read own links or admin; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Read own links or admin" ON public.athlete_members FOR SELECT TO authenticated USING (((user_id = auth.uid()) OR public.has_role(auth.uid(), 'admin'::public.app_role)));


--
-- Name: user_roles Read own roles or admin; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Read own roles or admin" ON public.user_roles FOR SELECT TO authenticated USING (((user_id = auth.uid()) OR public.has_role(auth.uid(), 'admin'::public.app_role)));


--
-- Name: brand_provider_assets Read unexpired public brand artwork; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Read unexpired public brand artwork" ON public.brand_provider_assets FOR SELECT TO authenticated, anon USING ((expires_at > now()));


--
-- Name: brand_proposal_activity Readers of a proposal read its history; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Readers of a proposal read its history" ON public.brand_proposal_activity FOR SELECT TO authenticated USING ((EXISTS ( SELECT 1
   FROM public.brand_proposals p
  WHERE (p.id = brand_proposal_activity.proposal_id))));


--
-- Name: fan_news_access Service process manages news access; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Service process manages news access" ON public.fan_news_access TO service_role USING (true) WITH CHECK (true);


--
-- Name: brand_organizations Signed-in users create an org; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Signed-in users create an org" ON public.brand_organizations FOR INSERT TO authenticated WITH CHECK ((created_by = auth.uid()));


--
-- Name: circle_events Signed-in users create own events; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Signed-in users create own events" ON public.circle_events FOR INSERT TO authenticated WITH CHECK ((created_by = auth.uid()));


--
-- Name: athlete_ai_insights; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.athlete_ai_insights ENABLE ROW LEVEL SECURITY;

--
-- Name: athlete_bio_links; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.athlete_bio_links ENABLE ROW LEVEL SECURITY;

--
-- Name: athlete_fan_apps; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.athlete_fan_apps ENABLE ROW LEVEL SECURITY;

--
-- Name: athlete_members; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.athlete_members ENABLE ROW LEVEL SECURITY;

--
-- Name: athlete_registry; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.athlete_registry ENABLE ROW LEVEL SECURITY;

--
-- Name: athlete_registry_private; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.athlete_registry_private ENABLE ROW LEVEL SECURITY;

--
-- Name: athlete_themes; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.athlete_themes ENABLE ROW LEVEL SECURITY;

--
-- Name: athletes; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.athletes ENABLE ROW LEVEL SECURITY;

--
-- Name: brand_identities; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.brand_identities ENABLE ROW LEVEL SECURITY;

--
-- Name: brand_invites; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.brand_invites ENABLE ROW LEVEL SECURITY;

--
-- Name: brand_members; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.brand_members ENABLE ROW LEVEL SECURITY;

--
-- Name: brand_organizations; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.brand_organizations ENABLE ROW LEVEL SECURITY;

--
-- Name: brand_proposal_activity; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.brand_proposal_activity ENABLE ROW LEVEL SECURITY;

--
-- Name: brand_proposals; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.brand_proposals ENABLE ROW LEVEL SECURITY;

--
-- Name: brand_provider_assets; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.brand_provider_assets ENABLE ROW LEVEL SECURITY;

--
-- Name: brand_shortlist; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.brand_shortlist ENABLE ROW LEVEL SECURITY;

--
-- Name: circle_community_posts; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.circle_community_posts ENABLE ROW LEVEL SECURITY;

--
-- Name: circle_event_approvals; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.circle_event_approvals ENABLE ROW LEVEL SECURITY;

--
-- Name: circle_event_rsvps; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.circle_event_rsvps ENABLE ROW LEVEL SECURITY;

--
-- Name: circle_event_status_log; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.circle_event_status_log ENABLE ROW LEVEL SECURITY;

--
-- Name: circle_events; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.circle_events ENABLE ROW LEVEL SECURITY;

--
-- Name: circle_members; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.circle_members ENABLE ROW LEVEL SECURITY;

--
-- Name: circle_reports; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.circle_reports ENABLE ROW LEVEL SECURITY;

--
-- Name: fan_news_access; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.fan_news_access ENABLE ROW LEVEL SECURITY;

--
-- Name: instagram_account_stats; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.instagram_account_stats ENABLE ROW LEVEL SECURITY;

--
-- Name: instagram_auth; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.instagram_auth ENABLE ROW LEVEL SECURITY;

--
-- Name: instagram_media; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.instagram_media ENABLE ROW LEVEL SECURITY;

--
-- Name: live_chat_messages; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.live_chat_messages ENABLE ROW LEVEL SECURITY;

--
-- Name: live_chat_messages live_chat_public_write; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY live_chat_public_write ON public.live_chat_messages FOR INSERT TO authenticated, anon WITH CHECK ((EXISTS ( SELECT 1
   FROM public.live_sessions s
  WHERE ((s.id = live_chat_messages.session_id) AND (s.status = ANY (ARRAY['scheduled'::text, 'live'::text]))))));


--
-- Name: live_chat_messages live_chat_read_active_sessions; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY live_chat_read_active_sessions ON public.live_chat_messages FOR SELECT TO authenticated, anon USING ((EXISTS ( SELECT 1
   FROM public.live_sessions s
  WHERE ((s.id = live_chat_messages.session_id) AND (s.status = ANY (ARRAY['scheduled'::text, 'live'::text, 'ended'::text]))))));


--
-- Name: live_sessions; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.live_sessions ENABLE ROW LEVEL SECURITY;

--
-- Name: live_sessions live_sessions_owner_create; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY live_sessions_owner_create ON public.live_sessions FOR INSERT TO authenticated WITH CHECK ((created_by = auth.uid()));


--
-- Name: live_sessions live_sessions_owner_read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY live_sessions_owner_read ON public.live_sessions FOR SELECT TO authenticated USING ((created_by = auth.uid()));


--
-- Name: live_sessions live_sessions_owner_update; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY live_sessions_owner_update ON public.live_sessions FOR UPDATE TO authenticated USING ((created_by = auth.uid())) WITH CHECK ((created_by = auth.uid()));


--
-- Name: live_sessions live_sessions_public_read_broadcasts; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY live_sessions_public_read_broadcasts ON public.live_sessions FOR SELECT TO authenticated, anon USING ((status = ANY (ARRAY['scheduled'::text, 'live'::text, 'ended'::text])));


--
-- Name: onboarding_state; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.onboarding_state ENABLE ROW LEVEL SECURITY;

--
-- Name: platform_connections; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.platform_connections ENABLE ROW LEVEL SECURITY;

--
-- Name: platform_follower_snapshots; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.platform_follower_snapshots ENABLE ROW LEVEL SECURITY;

--
-- Name: profiles; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

--
-- Name: sponsor_assets sponsor_admin_manage; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY sponsor_admin_manage ON public.sponsor_assets TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: sponsor_assets; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.sponsor_assets ENABLE ROW LEVEL SECURITY;

--
-- Name: sponsor_assets sponsor_public_approved; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY sponsor_public_approved ON public.sponsor_assets FOR SELECT TO authenticated, anon USING ((status = 'approved'::text));


--
-- Name: user_roles; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

--
-- Name: youtube_auth; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.youtube_auth ENABLE ROW LEVEL SECURITY;

--
-- Name: youtube_channel_stats; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.youtube_channel_stats ENABLE ROW LEVEL SECURITY;

--
-- Name: youtube_videos; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.youtube_videos ENABLE ROW LEVEL SECURITY;

--
-- Name: SCHEMA public; Type: ACL; Schema: -; Owner: -
--

GRANT USAGE ON SCHEMA public TO postgres;
GRANT USAGE ON SCHEMA public TO anon;
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT USAGE ON SCHEMA public TO service_role;


--
-- Name: FUNCTION accept_brand_invites(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.accept_brand_invites() FROM PUBLIC;
GRANT ALL ON FUNCTION public.accept_brand_invites() TO authenticated;
GRANT ALL ON FUNCTION public.accept_brand_invites() TO service_role;


--
-- Name: FUNCTION brand_event_totals(_event_ids uuid[]); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.brand_event_totals(_event_ids uuid[]) FROM PUBLIC;
GRANT ALL ON FUNCTION public.brand_event_totals(_event_ids uuid[]) TO authenticated;
GRANT ALL ON FUNCTION public.brand_event_totals(_event_ids uuid[]) TO service_role;


--
-- Name: FUNCTION brand_org_add_owner(); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.brand_org_add_owner() TO anon;
GRANT ALL ON FUNCTION public.brand_org_add_owner() TO authenticated;
GRANT ALL ON FUNCTION public.brand_org_add_owner() TO service_role;


--
-- Name: FUNCTION brand_proposal_guard(); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.brand_proposal_guard() TO anon;
GRANT ALL ON FUNCTION public.brand_proposal_guard() TO authenticated;
GRANT ALL ON FUNCTION public.brand_proposal_guard() TO service_role;


--
-- Name: FUNCTION brand_proposal_log(); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.brand_proposal_log() TO anon;
GRANT ALL ON FUNCTION public.brand_proposal_log() TO authenticated;
GRANT ALL ON FUNCTION public.brand_proposal_log() TO service_role;


--
-- Name: FUNCTION circle_check_in(_code text); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.circle_check_in(_code text) TO authenticated;
GRANT ALL ON FUNCTION public.circle_check_in(_code text) TO service_role;


--
-- Name: FUNCTION circle_event_spots(_event_id uuid); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.circle_event_spots(_event_id uuid) TO anon;
GRANT ALL ON FUNCTION public.circle_event_spots(_event_id uuid) TO authenticated;
GRANT ALL ON FUNCTION public.circle_event_spots(_event_id uuid) TO service_role;


--
-- Name: FUNCTION circle_rsvp_capacity(); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.circle_rsvp_capacity() TO anon;
GRANT ALL ON FUNCTION public.circle_rsvp_capacity() TO authenticated;
GRANT ALL ON FUNCTION public.circle_rsvp_capacity() TO service_role;


--
-- Name: FUNCTION circle_rsvp_promote(); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.circle_rsvp_promote() TO anon;
GRANT ALL ON FUNCTION public.circle_rsvp_promote() TO authenticated;
GRANT ALL ON FUNCTION public.circle_rsvp_promote() TO service_role;


--
-- Name: FUNCTION create_circle_profile(); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.create_circle_profile() TO anon;
GRANT ALL ON FUNCTION public.create_circle_profile() TO authenticated;
GRANT ALL ON FUNCTION public.create_circle_profile() TO service_role;


--
-- Name: FUNCTION grant_bootstrap_admin(); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.grant_bootstrap_admin() TO anon;
GRANT ALL ON FUNCTION public.grant_bootstrap_admin() TO authenticated;
GRANT ALL ON FUNCTION public.grant_bootstrap_admin() TO service_role;


--
-- Name: FUNCTION has_role(_user_id uuid, _role public.app_role); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.has_role(_user_id uuid, _role public.app_role) TO anon;
GRANT ALL ON FUNCTION public.has_role(_user_id uuid, _role public.app_role) TO authenticated;
GRANT ALL ON FUNCTION public.has_role(_user_id uuid, _role public.app_role) TO service_role;


--
-- Name: FUNCTION is_brand_member(_user_id uuid, _org_id uuid, _owner boolean); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.is_brand_member(_user_id uuid, _org_id uuid, _owner boolean) TO anon;
GRANT ALL ON FUNCTION public.is_brand_member(_user_id uuid, _org_id uuid, _owner boolean) TO authenticated;
GRANT ALL ON FUNCTION public.is_brand_member(_user_id uuid, _org_id uuid, _owner boolean) TO service_role;


--
-- Name: FUNCTION log_circle_event_status(); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.log_circle_event_status() TO anon;
GRANT ALL ON FUNCTION public.log_circle_event_status() TO authenticated;
GRANT ALL ON FUNCTION public.log_circle_event_status() TO service_role;


--
-- Name: FUNCTION manages_any_athlete(_user_id uuid, _ids uuid[]); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.manages_any_athlete(_user_id uuid, _ids uuid[]) TO anon;
GRANT ALL ON FUNCTION public.manages_any_athlete(_user_id uuid, _ids uuid[]) TO authenticated;
GRANT ALL ON FUNCTION public.manages_any_athlete(_user_id uuid, _ids uuid[]) TO service_role;


--
-- Name: FUNCTION manages_athlete(_user_id uuid, _athlete_id uuid); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.manages_athlete(_user_id uuid, _athlete_id uuid) TO anon;
GRANT ALL ON FUNCTION public.manages_athlete(_user_id uuid, _athlete_id uuid) TO authenticated;
GRANT ALL ON FUNCTION public.manages_athlete(_user_id uuid, _athlete_id uuid) TO service_role;


--
-- Name: FUNCTION registry_conflicts(_category text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.registry_conflicts(_category text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.registry_conflicts(_category text) TO authenticated;
GRANT ALL ON FUNCTION public.registry_conflicts(_category text) TO service_role;


--
-- Name: FUNCTION registry_metrics(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.registry_metrics() FROM PUBLIC;
GRANT ALL ON FUNCTION public.registry_metrics() TO authenticated;
GRANT ALL ON FUNCTION public.registry_metrics() TO service_role;


--
-- Name: FUNCTION set_fan_news_access_updated_at(); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.set_fan_news_access_updated_at() TO anon;
GRANT ALL ON FUNCTION public.set_fan_news_access_updated_at() TO authenticated;
GRANT ALL ON FUNCTION public.set_fan_news_access_updated_at() TO service_role;


--
-- Name: FUNCTION set_updated_at(); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.set_updated_at() TO anon;
GRANT ALL ON FUNCTION public.set_updated_at() TO authenticated;
GRANT ALL ON FUNCTION public.set_updated_at() TO service_role;


--
-- Name: FUNCTION stamp_circle_event_publish(); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.stamp_circle_event_publish() TO anon;
GRANT ALL ON FUNCTION public.stamp_circle_event_publish() TO authenticated;
GRANT ALL ON FUNCTION public.stamp_circle_event_publish() TO service_role;


--
-- Name: FUNCTION stamp_sponsor_approval(); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.stamp_sponsor_approval() TO anon;
GRANT ALL ON FUNCTION public.stamp_sponsor_approval() TO authenticated;
GRANT ALL ON FUNCTION public.stamp_sponsor_approval() TO service_role;


--
-- Name: TABLE athlete_ai_insights; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.athlete_ai_insights TO anon;
GRANT ALL ON TABLE public.athlete_ai_insights TO authenticated;
GRANT ALL ON TABLE public.athlete_ai_insights TO service_role;


--
-- Name: TABLE athlete_bio_links; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.athlete_bio_links TO anon;
GRANT ALL ON TABLE public.athlete_bio_links TO authenticated;
GRANT ALL ON TABLE public.athlete_bio_links TO service_role;


--
-- Name: TABLE athlete_fan_apps; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.athlete_fan_apps TO anon;
GRANT ALL ON TABLE public.athlete_fan_apps TO authenticated;
GRANT ALL ON TABLE public.athlete_fan_apps TO service_role;


--
-- Name: TABLE athlete_members; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.athlete_members TO anon;
GRANT ALL ON TABLE public.athlete_members TO authenticated;
GRANT ALL ON TABLE public.athlete_members TO service_role;


--
-- Name: TABLE athlete_registry; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.athlete_registry TO anon;
GRANT ALL ON TABLE public.athlete_registry TO authenticated;
GRANT ALL ON TABLE public.athlete_registry TO service_role;


--
-- Name: TABLE athlete_registry_private; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.athlete_registry_private TO anon;
GRANT ALL ON TABLE public.athlete_registry_private TO authenticated;
GRANT ALL ON TABLE public.athlete_registry_private TO service_role;


--
-- Name: TABLE athlete_themes; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.athlete_themes TO anon;
GRANT ALL ON TABLE public.athlete_themes TO authenticated;
GRANT ALL ON TABLE public.athlete_themes TO service_role;


--
-- Name: TABLE athletes; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.athletes TO anon;
GRANT ALL ON TABLE public.athletes TO authenticated;
GRANT ALL ON TABLE public.athletes TO service_role;


--
-- Name: TABLE brand_identities; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.brand_identities TO anon;
GRANT ALL ON TABLE public.brand_identities TO authenticated;
GRANT ALL ON TABLE public.brand_identities TO service_role;


--
-- Name: TABLE brand_invites; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.brand_invites TO anon;
GRANT ALL ON TABLE public.brand_invites TO authenticated;
GRANT ALL ON TABLE public.brand_invites TO service_role;


--
-- Name: TABLE brand_members; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.brand_members TO anon;
GRANT ALL ON TABLE public.brand_members TO authenticated;
GRANT ALL ON TABLE public.brand_members TO service_role;


--
-- Name: TABLE brand_organizations; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.brand_organizations TO anon;
GRANT ALL ON TABLE public.brand_organizations TO authenticated;
GRANT ALL ON TABLE public.brand_organizations TO service_role;


--
-- Name: TABLE brand_proposal_activity; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.brand_proposal_activity TO anon;
GRANT ALL ON TABLE public.brand_proposal_activity TO authenticated;
GRANT ALL ON TABLE public.brand_proposal_activity TO service_role;


--
-- Name: TABLE brand_proposals; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.brand_proposals TO anon;
GRANT ALL ON TABLE public.brand_proposals TO authenticated;
GRANT ALL ON TABLE public.brand_proposals TO service_role;


--
-- Name: TABLE brand_provider_assets; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.brand_provider_assets TO anon;
GRANT ALL ON TABLE public.brand_provider_assets TO authenticated;
GRANT ALL ON TABLE public.brand_provider_assets TO service_role;


--
-- Name: TABLE brand_shortlist; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.brand_shortlist TO anon;
GRANT ALL ON TABLE public.brand_shortlist TO authenticated;
GRANT ALL ON TABLE public.brand_shortlist TO service_role;


--
-- Name: TABLE circle_community_posts; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.circle_community_posts TO anon;
GRANT ALL ON TABLE public.circle_community_posts TO authenticated;
GRANT ALL ON TABLE public.circle_community_posts TO service_role;


--
-- Name: TABLE circle_event_approvals; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.circle_event_approvals TO anon;
GRANT ALL ON TABLE public.circle_event_approvals TO authenticated;
GRANT ALL ON TABLE public.circle_event_approvals TO service_role;


--
-- Name: TABLE circle_event_rsvps; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.circle_event_rsvps TO anon;
GRANT ALL ON TABLE public.circle_event_rsvps TO authenticated;
GRANT ALL ON TABLE public.circle_event_rsvps TO service_role;


--
-- Name: TABLE circle_event_status_log; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.circle_event_status_log TO anon;
GRANT ALL ON TABLE public.circle_event_status_log TO authenticated;
GRANT ALL ON TABLE public.circle_event_status_log TO service_role;


--
-- Name: TABLE circle_events; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.circle_events TO anon;
GRANT ALL ON TABLE public.circle_events TO authenticated;
GRANT ALL ON TABLE public.circle_events TO service_role;


--
-- Name: TABLE circle_members; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.circle_members TO anon;
GRANT ALL ON TABLE public.circle_members TO authenticated;
GRANT ALL ON TABLE public.circle_members TO service_role;


--
-- Name: TABLE circle_reports; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.circle_reports TO anon;
GRANT ALL ON TABLE public.circle_reports TO authenticated;
GRANT ALL ON TABLE public.circle_reports TO service_role;


--
-- Name: TABLE fan_news_access; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.fan_news_access TO anon;
GRANT ALL ON TABLE public.fan_news_access TO authenticated;
GRANT ALL ON TABLE public.fan_news_access TO service_role;


--
-- Name: TABLE instagram_account_stats; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.instagram_account_stats TO anon;
GRANT ALL ON TABLE public.instagram_account_stats TO authenticated;
GRANT ALL ON TABLE public.instagram_account_stats TO service_role;


--
-- Name: TABLE instagram_auth; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.instagram_auth TO anon;
GRANT ALL ON TABLE public.instagram_auth TO authenticated;
GRANT ALL ON TABLE public.instagram_auth TO service_role;


--
-- Name: TABLE instagram_media; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.instagram_media TO anon;
GRANT ALL ON TABLE public.instagram_media TO authenticated;
GRANT ALL ON TABLE public.instagram_media TO service_role;


--
-- Name: TABLE live_chat_messages; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.live_chat_messages TO anon;
GRANT ALL ON TABLE public.live_chat_messages TO authenticated;
GRANT ALL ON TABLE public.live_chat_messages TO service_role;


--
-- Name: TABLE live_sessions; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,REFERENCES,DELETE,TRIGGER,TRUNCATE,MAINTAIN ON TABLE public.live_sessions TO anon;
GRANT ALL ON TABLE public.live_sessions TO authenticated;
GRANT ALL ON TABLE public.live_sessions TO service_role;


--
-- Name: TABLE onboarding_state; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.onboarding_state TO service_role;


--
-- Name: TABLE platform_connections; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.platform_connections TO anon;
GRANT ALL ON TABLE public.platform_connections TO authenticated;
GRANT ALL ON TABLE public.platform_connections TO service_role;


--
-- Name: TABLE platform_follower_snapshots; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.platform_follower_snapshots TO anon;
GRANT ALL ON TABLE public.platform_follower_snapshots TO authenticated;
GRANT ALL ON TABLE public.platform_follower_snapshots TO service_role;


--
-- Name: TABLE profiles; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.profiles TO anon;
GRANT ALL ON TABLE public.profiles TO authenticated;
GRANT ALL ON TABLE public.profiles TO service_role;


--
-- Name: TABLE sponsor_assets; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.sponsor_assets TO anon;
GRANT ALL ON TABLE public.sponsor_assets TO authenticated;
GRANT ALL ON TABLE public.sponsor_assets TO service_role;


--
-- Name: TABLE user_roles; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.user_roles TO anon;
GRANT ALL ON TABLE public.user_roles TO authenticated;
GRANT ALL ON TABLE public.user_roles TO service_role;


--
-- Name: TABLE youtube_auth; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.youtube_auth TO anon;
GRANT ALL ON TABLE public.youtube_auth TO authenticated;
GRANT ALL ON TABLE public.youtube_auth TO service_role;


--
-- Name: TABLE youtube_channel_stats; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.youtube_channel_stats TO anon;
GRANT ALL ON TABLE public.youtube_channel_stats TO authenticated;
GRANT ALL ON TABLE public.youtube_channel_stats TO service_role;


--
-- Name: TABLE youtube_videos; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.youtube_videos TO anon;
GRANT ALL ON TABLE public.youtube_videos TO authenticated;
GRANT ALL ON TABLE public.youtube_videos TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR SEQUENCES; Type: DEFAULT ACL; Schema: public; Owner: -
--

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON SEQUENCES TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON SEQUENCES TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON SEQUENCES TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON SEQUENCES TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR SEQUENCES; Type: DEFAULT ACL; Schema: public; Owner: -
--

ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON SEQUENCES TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON SEQUENCES TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON SEQUENCES TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON SEQUENCES TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR FUNCTIONS; Type: DEFAULT ACL; Schema: public; Owner: -
--

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON FUNCTIONS TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON FUNCTIONS TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON FUNCTIONS TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON FUNCTIONS TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR FUNCTIONS; Type: DEFAULT ACL; Schema: public; Owner: -
--

ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON FUNCTIONS TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON FUNCTIONS TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON FUNCTIONS TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON FUNCTIONS TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR TABLES; Type: DEFAULT ACL; Schema: public; Owner: -
--

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON TABLES TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON TABLES TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON TABLES TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON TABLES TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR TABLES; Type: DEFAULT ACL; Schema: public; Owner: -
--

ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON TABLES TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON TABLES TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON TABLES TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON TABLES TO service_role;


--
-- PostgreSQL database dump complete
--




-- Required by historical migration 0021; absent from the December 2 dump.
-- Extension only: the cache-expiry job stays unscheduled during staging restore.
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA pg_catalog;
GRANT USAGE ON SCHEMA cron TO postgres;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA cron TO postgres;

-- The public dump clears search_path; the original storage policy script was
-- run separately with public visible. Restore that lookup before appending it.
SET search_path = public, pg_catalog;

-- Auth triggers
CREATE TRIGGER circle_profile_signup AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.create_circle_profile();
CREATE TRIGGER grant_bootstrap_admin AFTER INSERT OR UPDATE OF email_confirmed_at ON auth.users FOR EACH ROW EXECUTE FUNCTION public.grant_bootstrap_admin();


-- Private bucket configuration from supabase/baseline/README.md.
-- Plain inserts intentionally fail on conflicts rather than masking configuration drift.
INSERT INTO storage.buckets (id, name, public) VALUES
  ('circle-event-media', 'circle-event-media', false),
  ('sponsor-logos', 'sponsor-logos', false);


-- Storage policies
CREATE POLICY sponsor_storage_admin_read ON storage.objects AS PERMISSIVE FOR SELECT TO authenticated USING (((bucket_id = 'sponsor-logos'::text) AND has_role(auth.uid(), 'admin'::app_role)));
CREATE POLICY sponsor_storage_admin_insert ON storage.objects AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (((bucket_id = 'sponsor-logos'::text) AND has_role(auth.uid(), 'admin'::app_role)));
CREATE POLICY "Event media upload" ON storage.objects AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (((bucket_id = 'circle-event-media'::text) AND (has_role(auth.uid(), 'admin'::app_role) OR (EXISTS ( SELECT 1
   FROM circle_events e
  WHERE (((e.id)::text = (storage.foldername(objects.name))[1]) AND manages_athlete(auth.uid(), e.athlete_id)))))));
CREATE POLICY "Event media read" ON storage.objects AS PERMISSIVE FOR SELECT TO authenticated USING (((bucket_id = 'circle-event-media'::text) AND (has_role(auth.uid(), 'admin'::app_role) OR (EXISTS ( SELECT 1
   FROM circle_events e
  WHERE (((e.id)::text = (storage.foldername(objects.name))[1]) AND manages_athlete(auth.uid(), e.athlete_id)))))));
CREATE POLICY sponsor_storage_admin_update ON storage.objects AS PERMISSIVE FOR UPDATE TO authenticated USING (((bucket_id = 'sponsor-logos'::text) AND has_role(auth.uid(), 'admin'::app_role)));
CREATE POLICY sponsor_storage_admin_delete ON storage.objects AS PERMISSIVE FOR DELETE TO authenticated USING (((bucket_id = 'sponsor-logos'::text) AND has_role(auth.uid(), 'admin'::app_role)));
