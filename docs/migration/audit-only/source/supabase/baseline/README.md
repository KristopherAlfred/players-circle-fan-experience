# Database baseline (for moving to the company Supabase project)
Exact structure of the live database, captured Dec 2 2026. Not applied by Lovable.
Restore into a fresh Supabase project in this order:
1. public_schema.sql — all 38 tables, functions, triggers, RLS policies and grants
2. auth_triggers.sql — sign-up triggers on auth.users
3. Create private buckets: circle-event-media, sponsor-logos
4. storage_policies.sql — file access rules
Then restore the data export with pg_restore --data-only.
