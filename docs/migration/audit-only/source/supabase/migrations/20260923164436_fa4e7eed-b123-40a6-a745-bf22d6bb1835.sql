CREATE TABLE public.athlete_ai_insights (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  athlete_id uuid NOT NULL REFERENCES public.athletes(id) ON DELETE CASCADE,
  insight_type text NOT NULL DEFAULT 'trend',
  summary text NOT NULL,
  recommendation text,
  data_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX athlete_ai_insights_athlete_idx ON public.athlete_ai_insights (athlete_id, created_at DESC);
GRANT ALL ON public.athlete_ai_insights TO service_role;
ALTER TABLE public.athlete_ai_insights ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.instagram_auth (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  athlete_id uuid REFERENCES public.athletes(id) ON DELETE CASCADE,
  ig_user_id text NOT NULL,
  username text,
  page_id text,
  page_name text,
  access_token text NOT NULL,
  token_expires_at timestamptz,
  connected_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.instagram_auth TO service_role;
ALTER TABLE public.instagram_auth ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.instagram_account_stats (
  ig_user_id text PRIMARY KEY,
  username text,
  name text,
  biography text,
  profile_picture_url text,
  website text,
  followers_count bigint NOT NULL DEFAULT 0,
  follows_count bigint NOT NULL DEFAULT 0,
  media_count bigint NOT NULL DEFAULT 0,
  reach bigint NOT NULL DEFAULT 0,
  impressions bigint NOT NULL DEFAULT 0,
  profile_views bigint NOT NULL DEFAULT 0,
  last_synced_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.instagram_account_stats TO service_role;
ALTER TABLE public.instagram_account_stats ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.instagram_media (
  media_id text PRIMARY KEY,
  ig_user_id text NOT NULL,
  caption text,
  media_type text,
  media_product_type text,
  media_url text,
  thumbnail_url text,
  permalink text,
  like_count bigint NOT NULL DEFAULT 0,
  comments_count bigint NOT NULL DEFAULT 0,
  saved bigint NOT NULL DEFAULT 0,
  reach bigint NOT NULL DEFAULT 0,
  impressions bigint NOT NULL DEFAULT 0,
  "timestamp" timestamptz
);
CREATE INDEX instagram_media_user_idx ON public.instagram_media (ig_user_id, "timestamp" DESC);
GRANT ALL ON public.instagram_media TO service_role;
ALTER TABLE public.instagram_media ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.youtube_auth (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  athlete_id uuid REFERENCES public.athletes(id) ON DELETE CASCADE,
  channel_id text NOT NULL UNIQUE,
  channel_title text,
  handle text,
  access_token text NOT NULL,
  refresh_token text,
  token_expires_at timestamptz,
  connected_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.youtube_auth TO service_role;
ALTER TABLE public.youtube_auth ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.youtube_channel_stats (
  channel_id text PRIMARY KEY,
  athlete_id uuid REFERENCES public.athletes(id) ON DELETE CASCADE,
  title text,
  handle text,
  subscribers bigint NOT NULL DEFAULT 0,
  total_views bigint NOT NULL DEFAULT 0,
  total_videos bigint NOT NULL DEFAULT 0,
  thumbnail_url text,
  last_synced_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.youtube_channel_stats TO service_role;
ALTER TABLE public.youtube_channel_stats ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.youtube_videos (
  video_id text PRIMARY KEY,
  channel_id text NOT NULL,
  athlete_id uuid REFERENCES public.athletes(id) ON DELETE CASCADE,
  title text,
  description text,
  thumbnail_url text,
  published_at timestamptz,
  duration_seconds integer NOT NULL DEFAULT 0,
  view_count bigint NOT NULL DEFAULT 0,
  like_count bigint NOT NULL DEFAULT 0,
  comment_count bigint NOT NULL DEFAULT 0,
  last_synced_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX youtube_videos_channel_idx ON public.youtube_videos (channel_id, published_at DESC);
GRANT ALL ON public.youtube_videos TO service_role;
ALTER TABLE public.youtube_videos ENABLE ROW LEVEL SECURITY;