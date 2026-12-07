DROP POLICY IF EXISTS "live_sessions_public_read" ON public.live_sessions;
CREATE POLICY "live_sessions_public_read_broadcasts" ON public.live_sessions FOR SELECT TO anon, authenticated USING (status IN ('scheduled','live','ended'));
CREATE POLICY "live_sessions_owner_read" ON public.live_sessions FOR SELECT TO authenticated USING (created_by = auth.uid());