DROP POLICY IF EXISTS "App can insert athletes" ON public.athletes;
DROP POLICY IF EXISTS "App can update athletes" ON public.athletes;
DROP POLICY IF EXISTS "App can insert themes" ON public.athlete_themes;
DROP POLICY IF EXISTS "App can update themes" ON public.athlete_themes;
DROP POLICY IF EXISTS "App can insert bio links" ON public.athlete_bio_links;
DROP POLICY IF EXISTS "App can update bio links" ON public.athlete_bio_links;
CREATE POLICY "Managers can update athletes" ON public.athletes FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(),'admin') OR public.manages_athlete(auth.uid(), id))
  WITH CHECK (public.has_role(auth.uid(),'admin') OR public.manages_athlete(auth.uid(), id));
CREATE POLICY "Managers can insert themes" ON public.athlete_themes FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(),'admin') OR public.manages_athlete(auth.uid(), athlete_id));
CREATE POLICY "Managers can update themes" ON public.athlete_themes FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(),'admin') OR public.manages_athlete(auth.uid(), athlete_id))
  WITH CHECK (public.has_role(auth.uid(),'admin') OR public.manages_athlete(auth.uid(), athlete_id));
CREATE POLICY "Managers can insert bio links" ON public.athlete_bio_links FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(),'admin') OR public.manages_athlete(auth.uid(), athlete_id));
CREATE POLICY "Managers can update bio links" ON public.athlete_bio_links FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(),'admin') OR public.manages_athlete(auth.uid(), athlete_id))
  WITH CHECK (public.has_role(auth.uid(),'admin') OR public.manages_athlete(auth.uid(), athlete_id));
DROP POLICY IF EXISTS "sponsor_storage_public_approved" ON storage.objects;