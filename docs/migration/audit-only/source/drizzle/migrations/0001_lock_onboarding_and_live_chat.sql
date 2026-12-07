DROP POLICY IF EXISTS "App can read onboarding state" ON public.onboarding_state;
DROP POLICY IF EXISTS "App can insert onboarding state" ON public.onboarding_state;
DROP POLICY IF EXISTS "App can update onboarding state" ON public.onboarding_state;
REVOKE ALL ON public.onboarding_state FROM anon, authenticated;
GRANT ALL ON public.onboarding_state TO service_role;

DROP POLICY IF EXISTS "live_chat_public_read" ON public.live_chat_messages;
CREATE POLICY "live_chat_read_active_sessions" ON public.live_chat_messages
  FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.live_sessions s WHERE s.id = session_id AND s.status IN ('scheduled','live','ended')));