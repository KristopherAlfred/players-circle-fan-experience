CREATE TRIGGER circle_profile_signup AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.create_circle_profile();
CREATE TRIGGER grant_bootstrap_admin AFTER INSERT OR UPDATE OF email_confirmed_at ON auth.users FOR EACH ROW EXECUTE FUNCTION public.grant_bootstrap_admin();
