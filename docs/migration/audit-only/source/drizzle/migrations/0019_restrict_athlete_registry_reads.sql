DROP POLICY IF EXISTS "Signed-in users read registry" ON public.athlete_registry;
CREATE POLICY "Brand members and admins read registry" ON public.athlete_registry
FOR SELECT TO authenticated
USING (
  (SELECT public.has_role((SELECT auth.uid()), 'admin'))
  OR EXISTS (SELECT 1 FROM public.brand_members bm WHERE bm.user_id = (SELECT auth.uid()))
);