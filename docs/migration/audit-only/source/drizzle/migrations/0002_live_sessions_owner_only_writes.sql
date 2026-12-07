ALTER TABLE public.live_sessions ADD COLUMN IF NOT EXISTS created_by uuid DEFAULT auth.uid();
DROP POLICY IF EXISTS "live_sessions_create" ON public.live_sessions;
DROP POLICY IF EXISTS "live_sessions_update" ON public.live_sessions;
REVOKE INSERT, UPDATE ON public.live_sessions FROM anon;
GRANT SELECT ON public.live_sessions TO anon;
GRANT SELECT, INSERT, UPDATE ON public.live_sessions TO authenticated;
CREATE POLICY "live_sessions_owner_create" ON public.live_sessions FOR INSERT TO authenticated
  WITH CHECK (created_by = auth.uid());
CREATE POLICY "live_sessions_owner_update" ON public.live_sessions FOR UPDATE TO authenticated
  USING (created_by = auth.uid()) WITH CHECK (created_by = auth.uid());