CREATE TABLE public.fan_news_access (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 app_slug text NOT NULL CHECK (length(app_slug) BETWEEN 3 AND 40 AND app_slug ~ '^[a-z0-9-]+$'),
 country_code text NOT NULL CHECK (country_code ~ '^\+[1-9][0-9]{0,3}$'),
 phone text NOT NULL CHECK (phone ~ '^\+[1-9][0-9]{7,14}$'),
 consented_at timestamptz NOT NULL DEFAULT now(),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(app_slug, phone)
);
GRANT ALL ON public.fan_news_access TO service_role;
ALTER TABLE public.fan_news_access ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION public.set_fan_news_access_updated_at() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;
CREATE TRIGGER fan_news_access_updated_at BEFORE UPDATE ON public.fan_news_access FOR EACH ROW EXECUTE FUNCTION public.set_fan_news_access_updated_at();