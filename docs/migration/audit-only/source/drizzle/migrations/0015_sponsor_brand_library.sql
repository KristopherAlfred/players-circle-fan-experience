ALTER TABLE public.sponsor_assets
  ADD COLUMN IF NOT EXISTS verification text NOT NULL DEFAULT 'demo',
  ADD COLUMN IF NOT EXISTS variants jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS brand_approval_reference text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS brand_approver text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS provenance_notes text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS logo_scale numeric NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS backing text NOT NULL DEFAULT 'none';
ALTER TABLE public.sponsor_assets ADD CONSTRAINT sponsor_verification_check CHECK (verification IN ('demo','verified'));
ALTER TABLE public.sponsor_assets ADD CONSTRAINT sponsor_backing_check CHECK (backing IN ('none','gradient'));
ALTER TABLE public.sponsor_assets ADD CONSTRAINT sponsor_scale_check CHECK (logo_scale >= 0.6 AND logo_scale <= 1.6);

CREATE OR REPLACE FUNCTION public.stamp_sponsor_approval()
 RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $function$
BEGIN
 IF TG_OP = 'UPDATE' AND (NEW.name, NEW.primary_color, NEW.text_color, NEW.accent_color, NEW.svg_markup, NEW.logo_path, NEW.official_source, NEW.original_url, NEW.logo_on_dark_svg, NEW.logo_on_light_svg, NEW.palette_status, NEW.logo_on_dark_url, NEW.logo_on_light_url, NEW.variant_source, NEW.verification, NEW.variants, NEW.brand_approval_reference, NEW.brand_approver, NEW.provenance_notes, NEW.logo_scale, NEW.backing) IS DISTINCT FROM (OLD.name, OLD.primary_color, OLD.text_color, OLD.accent_color, OLD.svg_markup, OLD.logo_path, OLD.official_source, OLD.original_url, OLD.logo_on_dark_svg, OLD.logo_on_light_svg, OLD.palette_status, OLD.logo_on_dark_url, OLD.logo_on_light_url, OLD.variant_source, OLD.verification, OLD.variants, OLD.brand_approval_reference, OLD.brand_approver, OLD.provenance_notes, OLD.logo_scale, OLD.backing) THEN NEW.status := 'pending'; END IF;
 IF NEW.status = 'approved' THEN
   IF (NEW.svg_markup = '' OR NEW.logo_path = '') AND NEW.original_url = '' AND NOT (NEW.variants ? 'original') THEN RAISE EXCEPTION 'Original artwork is required before approval'; END IF;
   IF NEW.official_source !~ '^https://' THEN RAISE EXCEPTION 'An official source is required before approval'; END IF;
   IF NEW.verification = 'verified' AND (NOT (NEW.variants ? 'original') OR NEW.brand_approval_reference = '' OR NEW.brand_approver = '') THEN
     RAISE EXCEPTION 'Verified official status needs a validated original upload and brand approval details'; END IF;
   NEW.approved_by := auth.uid(); NEW.approved_at := now();
 ELSE NEW.approved_by := NULL; NEW.approved_at := NULL;
 END IF;
 NEW.updated_at := now(); RETURN NEW;
END;
$function$;

CREATE POLICY sponsor_storage_public_approved ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id = 'sponsor-logos' AND EXISTS (
    SELECT 1 FROM public.sponsor_assets s WHERE s.status = 'approved'
      AND (s.variants->'original'->>'path' = storage.objects.name OR s.variants->'on_dark'->>'path' = storage.objects.name OR s.variants->'on_light'->>'path' = storage.objects.name)));
CREATE POLICY sponsor_storage_admin_update ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'sponsor-logos' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY sponsor_storage_admin_delete ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'sponsor-logos' AND public.has_role(auth.uid(), 'admin'));