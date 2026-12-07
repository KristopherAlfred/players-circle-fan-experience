CREATE TYPE public.app_role AS ENUM ('admin','athlete','brand');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT, INSERT, DELETE ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE POLICY "Read own roles or admin" ON public.user_roles FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "Admins assign roles" ON public.user_roles FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Admins remove roles" ON public.user_roles FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(),'admin'));

CREATE TABLE public.athlete_members (
  user_id uuid NOT NULL,
  athlete_id uuid NOT NULL REFERENCES public.athletes(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, athlete_id)
);
GRANT SELECT, INSERT, DELETE ON public.athlete_members TO authenticated;
GRANT ALL ON public.athlete_members TO service_role;
ALTER TABLE public.athlete_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own links or admin" ON public.athlete_members FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "Admins link athletes" ON public.athlete_members FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Admins unlink athletes" ON public.athlete_members FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(),'admin'));

CREATE OR REPLACE FUNCTION public.manages_athlete(_user_id uuid, _athlete_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.athlete_members WHERE user_id = _user_id AND athlete_id = _athlete_id)
$$;

CREATE TABLE public.circle_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  athlete_id uuid NOT NULL REFERENCES public.athletes(id) ON DELETE CASCADE,
  created_by uuid NOT NULL DEFAULT auth.uid(),
  title text NOT NULL,
  event_type text NOT NULL DEFAULT 'athlete_hosted' CHECK (event_type IN ('athlete_hosted','partnership_available','sponsored','giveaway','meet_greet','watch_party','community','custom')),
  description text NOT NULL DEFAULT '',
  venue text NOT NULL DEFAULT '',
  city text NOT NULL DEFAULT '',
  lat double precision,
  lng double precision,
  starts_at timestamptz,
  ends_at timestamptz,
  capacity integer CHECK (capacity IS NULL OR capacity > 0),
  min_age integer CHECK (min_age IS NULL OR min_age BETWEEN 0 AND 99),
  sponsorship_available boolean NOT NULL DEFAULT false,
  hero_image_url text,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','submitted','under_review','partnership_pending','approved','scheduled','published','completed','archived','rejected','cancelled','revision_requested')),
  review_note text,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.circle_events TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.circle_events TO authenticated;
GRANT ALL ON public.circle_events TO service_role;
ALTER TABLE public.circle_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone sees published events" ON public.circle_events FOR SELECT TO anon, authenticated
  USING (status = 'published');
CREATE POLICY "Athletes see own events" ON public.circle_events FOR SELECT TO authenticated
  USING (public.manages_athlete(auth.uid(), athlete_id));
CREATE POLICY "Admins see all events" ON public.circle_events FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Athletes create drafts" ON public.circle_events FOR INSERT TO authenticated
  WITH CHECK ((public.manages_athlete(auth.uid(), athlete_id) AND status IN ('draft','submitted') AND created_by = auth.uid()) OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "Athletes edit own editable events" ON public.circle_events FOR UPDATE TO authenticated
  USING (public.manages_athlete(auth.uid(), athlete_id) AND status IN ('draft','revision_requested','rejected'))
  WITH CHECK (public.manages_athlete(auth.uid(), athlete_id) AND status IN ('draft','submitted'));
CREATE POLICY "Admins edit events" ON public.circle_events FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Athletes delete own drafts" ON public.circle_events FOR DELETE TO authenticated
  USING (public.manages_athlete(auth.uid(), athlete_id) AND status = 'draft');
CREATE POLICY "Admins delete events" ON public.circle_events FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(),'admin'));

CREATE TRIGGER circle_events_updated_at BEFORE UPDATE ON public.circle_events
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.circle_event_approvals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.circle_events(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('athlete_participation','sponsorship','publishing')),
  decision text NOT NULL CHECK (decision IN ('approved','rejected','revision_requested')),
  note text,
  decided_by uuid NOT NULL DEFAULT auth.uid(),
  decided_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.circle_event_approvals TO authenticated;
GRANT ALL ON public.circle_event_approvals TO service_role;
ALTER TABLE public.circle_event_approvals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins and event athletes read approvals" ON public.circle_event_approvals FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(),'admin') OR EXISTS (SELECT 1 FROM public.circle_events e WHERE e.id = event_id AND public.manages_athlete(auth.uid(), e.athlete_id)));
CREATE POLICY "Admins record approvals" ON public.circle_event_approvals FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(),'admin') AND decided_by = auth.uid());

CREATE TABLE public.circle_event_status_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.circle_events(id) ON DELETE CASCADE,
  from_status text,
  to_status text NOT NULL,
  changed_by uuid,
  changed_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.circle_event_status_log TO authenticated;
GRANT ALL ON public.circle_event_status_log TO service_role;
ALTER TABLE public.circle_event_status_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins and event athletes read log" ON public.circle_event_status_log FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(),'admin') OR EXISTS (SELECT 1 FROM public.circle_events e WHERE e.id = event_id AND public.manages_athlete(auth.uid(), e.athlete_id)));

CREATE OR REPLACE FUNCTION public.log_circle_event_status()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' OR NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO public.circle_event_status_log(event_id, from_status, to_status, changed_by)
    VALUES (NEW.id, CASE WHEN TG_OP = 'UPDATE' THEN OLD.status END, NEW.status, auth.uid());
  END IF;
  IF NEW.status = 'published' AND (TG_OP = 'INSERT' OR OLD.status <> 'published') THEN
    NEW.published_at := now();
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER circle_events_status_log BEFORE INSERT OR UPDATE ON public.circle_events
  FOR EACH ROW EXECUTE FUNCTION public.log_circle_event_status();