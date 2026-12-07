CREATE POLICY "Event media upload" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'circle-event-media' AND (
    public.has_role(auth.uid(),'admin') OR EXISTS (
      SELECT 1 FROM public.circle_events e WHERE e.id::text = (storage.foldername(name))[1] AND public.manages_athlete(auth.uid(), e.athlete_id))));
CREATE POLICY "Event media read" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'circle-event-media' AND (
    public.has_role(auth.uid(),'admin') OR EXISTS (
      SELECT 1 FROM public.circle_events e WHERE e.id::text = (storage.foldername(name))[1] AND public.manages_athlete(auth.uid(), e.athlete_id))));