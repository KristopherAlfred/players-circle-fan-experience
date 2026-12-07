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
