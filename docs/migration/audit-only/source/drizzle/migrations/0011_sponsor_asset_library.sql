CREATE TABLE public.sponsor_assets (
 id text PRIMARY KEY,
 name text NOT NULL,
 primary_color text NOT NULL CHECK (primary_color ~ '^#[0-9A-Fa-f]{6}$'),
 text_color text NOT NULL DEFAULT '#FFFFFF' CHECK (text_color ~ '^#[0-9A-Fa-f]{6}$'),
 accent_color text NOT NULL CHECK (accent_color ~ '^#[0-9A-Fa-f]{6}$'),
 svg_markup text NOT NULL DEFAULT '',
 logo_path text NOT NULL DEFAULT '',
 official_source text NOT NULL DEFAULT '',
 status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','retired')),
 approved_by uuid,
 approved_at timestamptz,
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.sponsor_assets TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.sponsor_assets TO authenticated;
GRANT ALL ON public.sponsor_assets TO service_role;
ALTER TABLE public.sponsor_assets ENABLE ROW LEVEL SECURITY;
CREATE POLICY sponsor_public_approved ON public.sponsor_assets FOR SELECT TO anon, authenticated USING (status = 'approved');
CREATE POLICY sponsor_admin_manage ON public.sponsor_assets FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE FUNCTION public.stamp_sponsor_approval() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
 IF TG_OP = 'UPDATE' AND (NEW.name, NEW.primary_color, NEW.text_color, NEW.accent_color, NEW.svg_markup, NEW.logo_path, NEW.official_source) IS DISTINCT FROM (OLD.name, OLD.primary_color, OLD.text_color, OLD.accent_color, OLD.svg_markup, OLD.logo_path, OLD.official_source) THEN
   NEW.status := 'pending';
 END IF;
 IF NEW.status = 'approved' THEN
   IF NEW.svg_markup = '' OR NEW.logo_path = '' OR NEW.official_source !~ '^https://' THEN RAISE EXCEPTION 'An original SVG and official source are required before approval'; END IF;
   NEW.approved_by := auth.uid(); NEW.approved_at := now();
 ELSE
   NEW.approved_by := NULL; NEW.approved_at := NULL;
 END IF;
 NEW.updated_at := now(); RETURN NEW;
END;
$$;
CREATE TRIGGER sponsor_approval BEFORE INSERT OR UPDATE ON public.sponsor_assets FOR EACH ROW EXECUTE FUNCTION public.stamp_sponsor_approval();
CREATE POLICY sponsor_storage_admin_read ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'sponsor-logos' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY sponsor_storage_admin_insert ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'sponsor-logos' AND public.has_role(auth.uid(), 'admin'));