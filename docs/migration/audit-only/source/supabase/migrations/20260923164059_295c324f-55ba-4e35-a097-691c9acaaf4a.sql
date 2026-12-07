CREATE TABLE public.platform_connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  athlete_id uuid,
  platform text NOT NULL,
  display_name text NOT NULL,
  handle text,
  connected boolean NOT NULL DEFAULT false,
  follower_count bigint,
  last_synced_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX platform_connections_athlete_platform_key
  ON public.platform_connections (COALESCE(athlete_id, '00000000-0000-0000-0000-000000000000'::uuid), platform);

GRANT SELECT ON public.platform_connections TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.platform_connections TO authenticated;
GRANT ALL ON public.platform_connections TO service_role;
ALTER TABLE public.platform_connections ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.platform_follower_snapshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  athlete_id uuid,
  platform text NOT NULL,
  captured_on date NOT NULL DEFAULT current_date,
  follower_count bigint NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.platform_follower_snapshots TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.platform_follower_snapshots TO authenticated;
GRANT ALL ON public.platform_follower_snapshots TO service_role;
ALTER TABLE public.platform_follower_snapshots ENABLE ROW LEVEL SECURITY;

INSERT INTO public.platform_connections (platform, display_name) VALUES
  ('instagram','Instagram'),
  ('youtube','YouTube'),
  ('tiktok','TikTok'),
  ('x','X (Twitter)'),
  ('facebook','Facebook'),
  ('twitch','Twitch'),
  ('spotify','Spotify'),
  ('mailchimp','Mailchimp');

CREATE POLICY "Anyone can read the shared connector catalog"
ON public.platform_connections FOR SELECT TO anon, authenticated
USING (athlete_id IS NULL);
CREATE POLICY "Athletes can read their own connections"
ON public.platform_connections FOR SELECT TO authenticated
USING (auth.uid() = athlete_id);
CREATE POLICY "Athletes can insert their own connections"
ON public.platform_connections FOR INSERT TO authenticated
WITH CHECK (auth.uid() = athlete_id);
CREATE POLICY "Athletes can update their own connections"
ON public.platform_connections FOR UPDATE TO authenticated
USING (auth.uid() = athlete_id) WITH CHECK (auth.uid() = athlete_id);
CREATE POLICY "Athletes can delete their own connections"
ON public.platform_connections FOR DELETE TO authenticated
USING (auth.uid() = athlete_id);
CREATE POLICY "Athletes can read their own follower snapshots"
ON public.platform_follower_snapshots FOR SELECT TO authenticated
USING (auth.uid() = athlete_id);
CREATE POLICY "Athletes can insert their own follower snapshots"
ON public.platform_follower_snapshots FOR INSERT TO authenticated
WITH CHECK (auth.uid() = athlete_id);
CREATE POLICY "Athletes can update their own follower snapshots"
ON public.platform_follower_snapshots FOR UPDATE TO authenticated
USING (auth.uid() = athlete_id) WITH CHECK (auth.uid() = athlete_id);
CREATE POLICY "Athletes can delete their own follower snapshots"
ON public.platform_follower_snapshots FOR DELETE TO authenticated
USING (auth.uid() = athlete_id);

CREATE TABLE public.athletes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_key text UNIQUE,
  full_name text NOT NULL,
  display_name text,
  sport text,
  sport_icon text,
  gender text,
  team_or_league text,
  competition_level text,
  league text,
  position text,
  bio_short text,
  profile_photo_url text,
  onboarding_completed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.athletes TO anon, authenticated;
GRANT ALL ON public.athletes TO service_role;
ALTER TABLE public.athletes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "App can read athletes" ON public.athletes FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "App can insert athletes" ON public.athletes FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "App can update athletes" ON public.athletes FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

CREATE TABLE public.athlete_themes (
  athlete_id uuid PRIMARY KEY REFERENCES public.athletes(id) ON DELETE CASCADE,
  template_id text NOT NULL DEFAULT 'default',
  bg_solid text NOT NULL DEFAULT '#050505',
  gradient_from text NOT NULL DEFAULT '#050505',
  gradient_via text NOT NULL DEFAULT '#0b0b0d',
  gradient_to text NOT NULL DEFAULT '#000000',
  accent_color text NOT NULL DEFAULT '#e11d2a',
  accent_hover text NOT NULL DEFAULT '#b8121f',
  button_bg text NOT NULL DEFAULT '#e11d2a',
  button_text text NOT NULL DEFAULT '#ffffff',
  button_border_radius integer NOT NULL DEFAULT 12,
  background_image text,
  logo_url text,
  tagline text,
  headline text,
  subheadline text,
  fan_app_name text,
  is_published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.athlete_themes TO anon, authenticated;
GRANT ALL ON public.athlete_themes TO service_role;
ALTER TABLE public.athlete_themes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "App can read themes" ON public.athlete_themes FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "App can insert themes" ON public.athlete_themes FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "App can update themes" ON public.athlete_themes FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

CREATE TABLE public.athlete_bio_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  athlete_id uuid NOT NULL REFERENCES public.athletes(id) ON DELETE CASCADE,
  slug text NOT NULL UNIQUE,
  destination_app_url text,
  is_published boolean NOT NULL DEFAULT true,
  click_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX athlete_bio_links_athlete_idx ON public.athlete_bio_links (athlete_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.athlete_bio_links TO anon, authenticated;
GRANT ALL ON public.athlete_bio_links TO service_role;
ALTER TABLE public.athlete_bio_links ENABLE ROW LEVEL SECURITY;
CREATE POLICY "App can read bio links" ON public.athlete_bio_links FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "App can insert bio links" ON public.athlete_bio_links FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "App can update bio links" ON public.athlete_bio_links FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

CREATE TABLE public.onboarding_state (
  profile_key text PRIMARY KEY,
  has_completed_onboarding boolean NOT NULL DEFAULT false,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.onboarding_state TO anon, authenticated;
GRANT ALL ON public.onboarding_state TO service_role;
ALTER TABLE public.onboarding_state ENABLE ROW LEVEL SECURITY;
CREATE POLICY "App can read onboarding state" ON public.onboarding_state FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "App can insert onboarding state" ON public.onboarding_state FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "App can update onboarding state" ON public.onboarding_state FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END; $$
LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER athletes_updated_at BEFORE UPDATE ON public.athletes FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER athlete_themes_updated_at BEFORE UPDATE ON public.athlete_themes FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER athlete_bio_links_updated_at BEFORE UPDATE ON public.athlete_bio_links FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER onboarding_state_updated_at BEFORE UPDATE ON public.onboarding_state FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.athlete_fan_apps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  athlete_id uuid NOT NULL REFERENCES public.athletes(id) ON DELETE CASCADE,
  slug text NOT NULL UNIQUE,
  app_name text,
  config jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_published boolean NOT NULL DEFAULT false,
  view_count integer NOT NULL DEFAULT 0,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT athlete_fan_apps_athlete_id_key UNIQUE (athlete_id)
);
CREATE INDEX athlete_fan_apps_athlete_id_idx ON public.athlete_fan_apps(athlete_id);
GRANT SELECT ON public.athlete_fan_apps TO anon, authenticated;
GRANT ALL ON public.athlete_fan_apps TO service_role;
ALTER TABLE public.athlete_fan_apps ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Published fan apps are readable by anyone"
ON public.athlete_fan_apps FOR SELECT
USING (is_published = true);
CREATE TRIGGER set_athlete_fan_apps_updated_at
BEFORE UPDATE ON public.athlete_fan_apps
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.live_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  athlete_id uuid REFERENCES public.athletes(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT 'Live',
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','live','ended')),
  scheduled_at timestamptz,
  started_at timestamptz,
  ended_at timestamptz,
  pinned_items jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.live_chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.live_sessions(id) ON DELETE CASCADE,
  username text NOT NULL DEFAULT 'Fan',
  body text NOT NULL,
  kind text NOT NULL DEFAULT 'chat' CHECK (kind IN ('chat','reaction')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT live_chat_body_len CHECK (char_length(body) BETWEEN 1 AND 300)
);
CREATE INDEX live_sessions_athlete_idx ON public.live_sessions (athlete_id, created_at DESC);
CREATE INDEX live_chat_session_idx ON public.live_chat_messages (session_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE ON public.live_sessions TO anon, authenticated;
GRANT ALL ON public.live_sessions TO service_role;
GRANT SELECT, INSERT ON public.live_chat_messages TO anon, authenticated;
GRANT ALL ON public.live_chat_messages TO service_role;
ALTER TABLE public.live_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.live_chat_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "live_sessions_public_read" ON public.live_sessions FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "live_sessions_create" ON public.live_sessions FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "live_sessions_update" ON public.live_sessions FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "live_chat_public_read" ON public.live_chat_messages FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "live_chat_public_write" ON public.live_chat_messages FOR INSERT TO anon, authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.live_sessions s WHERE s.id = session_id AND s.status IN ('scheduled','live')));
CREATE TRIGGER live_sessions_updated_at BEFORE UPDATE ON public.live_sessions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
ALTER PUBLICATION supabase_realtime ADD TABLE public.live_sessions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.live_chat_messages;