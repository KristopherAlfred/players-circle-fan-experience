ALTER TABLE public.sponsor_assets ADD COLUMN logo_on_dark_svg text NOT NULL DEFAULT '';
ALTER TABLE public.sponsor_assets ADD COLUMN logo_on_light_svg text NOT NULL DEFAULT '';
ALTER TABLE public.sponsor_assets ADD COLUMN palette_status text NOT NULL DEFAULT 'supplied' CHECK (palette_status IN ('supplied','verified'));
COMMENT ON COLUMN public.sponsor_assets.palette_status IS 'supplied = colors provided by PlayersOS, not verified against brand guidelines; verified = checked against official brand guidelines';
CREATE OR REPLACE FUNCTION public.stamp_sponsor_approval() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
 IF TG_OP = 'UPDATE' AND (NEW.name, NEW.primary_color, NEW.text_color, NEW.accent_color, NEW.svg_markup, NEW.logo_path, NEW.official_source, NEW.original_url, NEW.logo_on_dark_svg, NEW.logo_on_light_svg, NEW.palette_status) IS DISTINCT FROM (OLD.name, OLD.primary_color, OLD.text_color, OLD.accent_color, OLD.svg_markup, OLD.logo_path, OLD.official_source, OLD.original_url, OLD.logo_on_dark_svg, OLD.logo_on_light_svg, OLD.palette_status) THEN NEW.status := 'pending'; END IF;
 IF NEW.status = 'approved' THEN
   IF (NEW.svg_markup = '' OR NEW.logo_path = '') AND NEW.original_url = '' THEN RAISE EXCEPTION 'Original artwork is required before approval'; END IF;
   IF NEW.official_source !~ '^https://' THEN RAISE EXCEPTION 'An official source is required before approval'; END IF;
   NEW.approved_by := auth.uid(); NEW.approved_at := now();
 ELSE NEW.approved_by := NULL; NEW.approved_at := NULL;
 END IF;
 NEW.updated_at := now(); RETURN NEW;
END;
$$;