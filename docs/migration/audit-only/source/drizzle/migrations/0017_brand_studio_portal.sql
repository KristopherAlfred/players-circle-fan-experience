CREATE TABLE public.brand_organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  industry text NOT NULL DEFAULT '',
  primary_color text NOT NULL DEFAULT '#E1261C',
  goals text[] NOT NULL DEFAULT '{}',
  markets text[] NOT NULL DEFAULT '{}',
  budget_range text NOT NULL DEFAULT '',
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.brand_members (
  org_id uuid NOT NULL REFERENCES public.brand_organizations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('owner','member')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (org_id, user_id)
);
CREATE TABLE public.brand_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.brand_organizations(id) ON DELETE CASCADE,
  email text NOT NULL,
  invited_by uuid NOT NULL,
  accepted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.brand_proposals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.brand_organizations(id) ON DELETE CASCADE,
  created_by uuid NOT NULL,
  title text NOT NULL,
  status text NOT NULL DEFAULT 'draft',
  source_event_id uuid REFERENCES public.circle_events(id) ON DELETE SET NULL,
  published_event_id uuid REFERENCES public.circle_events(id) ON DELETE SET NULL,
  athlete_ids uuid[] NOT NULL DEFAULT '{}',
  athlete_names text[] NOT NULL DEFAULT '{}',
  groups text[] NOT NULL DEFAULT '{}',
  goals text[] NOT NULL DEFAULT '{}',
  city text NOT NULL DEFAULT '',
  start_date date,
  end_date date,
  budget_min integer,
  budget_max integer,
  tier text NOT NULL DEFAULT '',
  deliverables text[] NOT NULL DEFAULT '{}',
  brief text NOT NULL DEFAULT '',
  concept jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT brand_proposal_status CHECK (status IN ('draft','submitted','in_review','athlete_review','athlete_approved','proposal_sent','negotiating','contracted','in_production','approved_to_publish','published','completed','declined','withdrawn'))
);
CREATE TABLE public.brand_proposal_activity (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  proposal_id uuid NOT NULL REFERENCES public.brand_proposals(id) ON DELETE CASCADE,
  actor uuid,
  from_status text,
  to_status text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.brand_shortlist (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.brand_organizations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  item_key text NOT NULL,
  label text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (org_id, item_key)
);

GRANT SELECT, INSERT, UPDATE ON public.brand_organizations TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.brand_members TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.brand_invites TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.brand_proposals TO authenticated;
GRANT SELECT ON public.brand_proposal_activity TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.brand_shortlist TO authenticated;
GRANT ALL ON public.brand_organizations, public.brand_members, public.brand_invites, public.brand_proposals, public.brand_proposal_activity, public.brand_shortlist TO service_role;

ALTER TABLE public.brand_organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brand_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brand_invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brand_proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brand_proposal_activity ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brand_shortlist ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_brand_member(_user_id uuid, _org_id uuid, _owner boolean DEFAULT false)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.brand_members WHERE user_id = _user_id AND org_id = _org_id AND (NOT _owner OR role = 'owner'))
$$;
CREATE OR REPLACE FUNCTION public.manages_any_athlete(_user_id uuid, _ids uuid[])
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.athlete_members WHERE user_id = _user_id AND athlete_id = ANY(_ids))
$$;

CREATE POLICY "Members read their org" ON public.brand_organizations FOR SELECT TO authenticated
  USING (public.is_brand_member(auth.uid(), id) OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "Signed-in users create an org" ON public.brand_organizations FOR INSERT TO authenticated
  WITH CHECK (created_by = auth.uid());
CREATE POLICY "Owners update their org" ON public.brand_organizations FOR UPDATE TO authenticated
  USING (public.is_brand_member(auth.uid(), id, true) OR public.has_role(auth.uid(),'admin'))
  WITH CHECK (public.is_brand_member(auth.uid(), id, true) OR public.has_role(auth.uid(),'admin'));

CREATE POLICY "Members read teammates" ON public.brand_members FOR SELECT TO authenticated
  USING (public.is_brand_member(auth.uid(), org_id) OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "Admins add members" ON public.brand_members FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Owners remove members" ON public.brand_members FOR DELETE TO authenticated
  USING (public.is_brand_member(auth.uid(), org_id, true) OR public.has_role(auth.uid(),'admin'));

CREATE POLICY "Owners and invitees read invites" ON public.brand_invites FOR SELECT TO authenticated
  USING (public.is_brand_member(auth.uid(), org_id, true) OR public.has_role(auth.uid(),'admin') OR lower(email) = lower(coalesce(auth.jwt()->>'email','')));
CREATE POLICY "Owners invite" ON public.brand_invites FOR INSERT TO authenticated
  WITH CHECK (invited_by = auth.uid() AND (public.is_brand_member(auth.uid(), org_id, true) OR public.has_role(auth.uid(),'admin')));
CREATE POLICY "Owners revoke invites" ON public.brand_invites FOR DELETE TO authenticated
  USING (public.is_brand_member(auth.uid(), org_id, true) OR public.has_role(auth.uid(),'admin'));

CREATE POLICY "Org, admins and athlete managers read proposals" ON public.brand_proposals FOR SELECT TO authenticated
  USING (public.is_brand_member(auth.uid(), org_id) OR public.has_role(auth.uid(),'admin')
    OR (status NOT IN ('draft','submitted','in_review','withdrawn') AND public.manages_any_athlete(auth.uid(), athlete_ids)));
CREATE POLICY "Members draft proposals" ON public.brand_proposals FOR INSERT TO authenticated
  WITH CHECK (created_by = auth.uid() AND status = 'draft' AND public.is_brand_member(auth.uid(), org_id));
CREATE POLICY "Org, admins and managers update proposals" ON public.brand_proposals FOR UPDATE TO authenticated
  USING (public.is_brand_member(auth.uid(), org_id) OR public.has_role(auth.uid(),'admin') OR public.manages_any_athlete(auth.uid(), athlete_ids))
  WITH CHECK (public.is_brand_member(auth.uid(), org_id) OR public.has_role(auth.uid(),'admin') OR public.manages_any_athlete(auth.uid(), athlete_ids));
CREATE POLICY "Members delete drafts" ON public.brand_proposals FOR DELETE TO authenticated
  USING (status = 'draft' AND public.is_brand_member(auth.uid(), org_id));

CREATE POLICY "Readers of a proposal read its history" ON public.brand_proposal_activity FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.brand_proposals p WHERE p.id = proposal_id));

CREATE POLICY "Members manage shortlist" ON public.brand_shortlist FOR SELECT TO authenticated
  USING (public.is_brand_member(auth.uid(), org_id));
CREATE POLICY "Members add to shortlist" ON public.brand_shortlist FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND public.is_brand_member(auth.uid(), org_id));
CREATE POLICY "Members remove from shortlist" ON public.brand_shortlist FOR DELETE TO authenticated
  USING (public.is_brand_member(auth.uid(), org_id));

CREATE OR REPLACE FUNCTION public.brand_org_add_owner() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.brand_members (org_id, user_id, role) VALUES (NEW.id, NEW.created_by, 'owner') ON CONFLICT DO NOTHING;
  RETURN NEW;
END $$;
CREATE TRIGGER brand_org_add_owner AFTER INSERT ON public.brand_organizations FOR EACH ROW EXECUTE FUNCTION public.brand_org_add_owner();

CREATE OR REPLACE FUNCTION public.accept_brand_invites() RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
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
REVOKE EXECUTE ON FUNCTION public.accept_brand_invites() FROM anon, public;
GRANT EXECUTE ON FUNCTION public.accept_brand_invites() TO authenticated;

-- Approval gates: brands draft/submit/withdraw; athlete managers approve or decline at athlete review; PlayersTV admins run the rest.
CREATE OR REPLACE FUNCTION public.brand_proposal_guard() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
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
CREATE TRIGGER brand_proposal_guard BEFORE UPDATE ON public.brand_proposals FOR EACH ROW EXECUTE FUNCTION public.brand_proposal_guard();

CREATE OR REPLACE FUNCTION public.brand_proposal_log() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' OR NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO public.brand_proposal_activity (proposal_id, actor, from_status, to_status)
      VALUES (NEW.id, auth.uid(), CASE WHEN TG_OP = 'INSERT' THEN NULL ELSE OLD.status END, NEW.status);
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER brand_proposal_log AFTER INSERT OR UPDATE ON public.brand_proposals FOR EACH ROW EXECUTE FUNCTION public.brand_proposal_log();

-- Aggregate-only event totals for published events (no fan identities).
CREATE OR REPLACE FUNCTION public.brand_event_totals(_event_ids uuid[])
RETURNS TABLE(event_id uuid, rsvps integer, checked_in integer, capacity integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT e.id,
    (SELECT count(*)::int FROM public.circle_event_rsvps r WHERE r.event_id = e.id AND r.status <> 'cancelled'),
    (SELECT count(*)::int FROM public.circle_event_rsvps r WHERE r.event_id = e.id AND r.checked_in_at IS NOT NULL),
    e.capacity
  FROM public.circle_events e WHERE e.id = ANY(_event_ids) AND e.status = 'published'
$$;
REVOKE EXECUTE ON FUNCTION public.brand_event_totals(uuid[]) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.brand_event_totals(uuid[]) TO authenticated;