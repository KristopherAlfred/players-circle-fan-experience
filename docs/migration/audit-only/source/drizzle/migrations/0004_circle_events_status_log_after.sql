DROP TRIGGER circle_events_status_log ON public.circle_events;
CREATE OR REPLACE FUNCTION public.stamp_circle_event_publish()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.status = 'published' AND (TG_OP = 'INSERT' OR OLD.status <> 'published') THEN NEW.published_at := now(); END IF;
  RETURN NEW;
END $$;
CREATE OR REPLACE FUNCTION public.log_circle_event_status()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' OR NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO public.circle_event_status_log(event_id, from_status, to_status, changed_by)
    VALUES (NEW.id, CASE WHEN TG_OP = 'UPDATE' THEN OLD.status END, NEW.status, auth.uid());
  END IF;
  RETURN NULL;
END $$;
CREATE TRIGGER circle_events_publish_stamp BEFORE INSERT OR UPDATE ON public.circle_events
  FOR EACH ROW EXECUTE FUNCTION public.stamp_circle_event_publish();
CREATE TRIGGER circle_events_status_log AFTER INSERT OR UPDATE ON public.circle_events
  FOR EACH ROW EXECUTE FUNCTION public.log_circle_event_status();