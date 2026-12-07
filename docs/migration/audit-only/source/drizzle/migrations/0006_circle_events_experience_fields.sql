ALTER TABLE public.circle_events
  ADD COLUMN hero_video_url text,
  ADD COLUMN ticket_tiers jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN giveaways jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN cohost_athlete_ids uuid[] NOT NULL DEFAULT '{}',
  ADD COLUMN rsvp_required boolean NOT NULL DEFAULT true,
  ADD COLUMN page jsonb NOT NULL DEFAULT '{}'::jsonb;