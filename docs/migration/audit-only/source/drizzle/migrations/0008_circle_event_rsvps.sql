CREATE TABLE public.circle_event_rsvps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.circle_events(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  ticket_tier text NOT NULL DEFAULT 'General admission',
  code text NOT NULL UNIQUE DEFAULT upper(substr(replace(gen_random_uuid()::text,'-',''),1,10)),
  status text NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed','waitlist','cancelled')),
  checked_in_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (event_id, user_id)
);
GRANT SELECT, INSERT, UPDATE ON public.circle_event_rsvps TO authenticated;
GRANT ALL ON public.circle_event_rsvps TO service_role;
ALTER TABLE public.circle_event_rsvps ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Fans read own tickets" ON public.circle_event_rsvps FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Hosts read guest list" ON public.circle_event_rsvps FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(),'admin') OR EXISTS (SELECT 1 FROM public.circle_events e WHERE e.id = event_id AND public.manages_athlete(auth.uid(), e.athlete_id)));
CREATE POLICY "Fans RSVP to published events" ON public.circle_event_rsvps FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND checked_in_at IS NULL AND EXISTS (SELECT 1 FROM public.circle_events e WHERE e.id = event_id AND e.status = 'published'));
CREATE POLICY "Fans cancel own ticket" ON public.circle_event_rsvps FOR UPDATE TO authenticated
  USING (user_id = auth.uid() AND checked_in_at IS NULL) WITH CHECK (user_id = auth.uid() AND status = 'cancelled' AND checked_in_at IS NULL);

-- Capacity → waitlist, and promote from waitlist on cancel.
CREATE OR REPLACE FUNCTION public.circle_rsvp_capacity()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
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
CREATE TRIGGER circle_rsvp_capacity BEFORE INSERT ON public.circle_event_rsvps FOR EACH ROW EXECUTE FUNCTION public.circle_rsvp_capacity();

CREATE OR REPLACE FUNCTION public.circle_rsvp_promote()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF OLD.status = 'confirmed' AND NEW.status = 'cancelled' THEN
    UPDATE public.circle_event_rsvps SET status = 'confirmed'
    WHERE id = (SELECT id FROM public.circle_event_rsvps WHERE event_id = NEW.event_id AND status = 'waitlist' ORDER BY created_at LIMIT 1);
  END IF;
  RETURN NULL;
END $$;
CREATE TRIGGER circle_rsvp_promote AFTER UPDATE ON public.circle_event_rsvps FOR EACH ROW EXECUTE FUNCTION public.circle_rsvp_promote();

-- Public, aggregated spot count (no fan identities).
CREATE OR REPLACE FUNCTION public.circle_event_spots(_event_id uuid)
RETURNS integer LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT count(*)::int FROM public.circle_event_rsvps r JOIN public.circle_events e ON e.id = r.event_id
  WHERE r.event_id = _event_id AND r.status = 'confirmed' AND e.status = 'published'
$$;
GRANT EXECUTE ON FUNCTION public.circle_event_spots(uuid) TO anon, authenticated;

-- Staff check-in: validates each code once.
CREATE OR REPLACE FUNCTION public.circle_check_in(_code text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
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
REVOKE EXECUTE ON FUNCTION public.circle_check_in(text) FROM anon;
GRANT EXECUTE ON FUNCTION public.circle_check_in(text) TO authenticated;