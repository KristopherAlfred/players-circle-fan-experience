CREATE OR REPLACE FUNCTION public.grant_bootstrap_admin()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF lower(NEW.email) = 'kris.alfred@playerstv.com' AND NEW.email_confirmed_at IS NOT NULL THEN
    INSERT INTO public.user_roles(user_id, role) VALUES (NEW.id, 'admin') ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER grant_bootstrap_admin AFTER INSERT OR UPDATE OF email_confirmed_at ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.grant_bootstrap_admin();
INSERT INTO public.user_roles(user_id, role)
  SELECT id, 'admin' FROM auth.users WHERE lower(email) = 'kris.alfred@playerstv.com' AND email_confirmed_at IS NOT NULL
  ON CONFLICT DO NOTHING;