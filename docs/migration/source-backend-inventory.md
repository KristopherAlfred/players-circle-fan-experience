# Source backend inventory

Source: **Homecoming Gathering Guide**, read-only snapshot commit `2a7a66bd` (project ID `a5182a8b-aa46-4023-98b9-bb9010a931b1`). Audit date: December 7, 2026.

This is a **source-code inventory, not live-backend verification**. No source files, live records, users, or backend settings were changed or queried. Paths below are relative to the source project. **`B`** means `supabase/baseline/public_schema.sql`.

## Executive findings

- 38 application tables, all in `public`; all 38 have RLS enabled.
- 22 public SQL functions were verified directly against the baseline, plus public and `auth.users` triggers.
- Two complementary histories exist: four early Supabase migrations and 22 journal-ordered Drizzle migrations.
- A documented December 2, 2026 public-schema baseline is the strongest consolidated structure, but it is three SQL files plus manual bucket setup—not a complete backend export.
- The source has no checked-in `supabase/functions/` tree. Ten backend services are TanStack Start routes/handlers and move with the application host.
- Two private buckets are documented: `circle-event-media` and `sponsor-logos`.
- Live identities, records, objects, provider settings, secrets, and enabled jobs remain unverified until an authorized source operator runs the inventory.
- Migration blockers include event-policy overlap that permits creator lifecycle changes outside the narrow approval model, public service-role handlers without visible caller authorization, persisted source-signed media URLs, inconsistent athlete/auth UUID assumptions, and a browser-bundled admin credential name.

## 1. Application tables (38)

| Table | Purpose | Definition |
| --- | --- | --- |
| `public.athlete_ai_insights` | Athlete AI summaries/recommendations and JSON snapshots | `B:400-408` |
| `public.athlete_bio_links` | Athlete slug, destination, publication and clicks | `B:415-424` |
| `public.athlete_fan_apps` | Athlete fan-app slug/configuration/publication/views | `B:431-442` |
| `public.athlete_members` | User-to-athlete management links | `B:449-453` |
| `public.athlete_registry` | Canonical registry, sport/market/topic/event metadata | `B:460-480` |
| `public.athlete_registry_private` | Conflicts, exclusivity, manager contact/internal notes; sensitive | `B:487-494` |
| `public.athlete_themes` | Athlete presentation, branding and media configuration | `B:501-522` |
| `public.athletes` | Athlete UUID, unique profile key and onboarding fields | `B:529-546` |
| `public.brand_identities` | Canonical domain branding and provider metadata | `B:553-568` |
| `public.brand_invites` | Organization invitations and acceptance | `B:582-589` |
| `public.brand_members` | Organization/user membership, owner/member check | `B:596-602` |
| `public.brand_organizations` | Organization branding, goals, markets and budget | `B:609-621` |
| `public.brand_proposal_activity` | Proposal status audit | `B:628-635` |
| `public.brand_proposals` | Brand workflow, event links, athletes, deliverables/concepts | `B:642-666` |
| `public.brand_provider_assets` | Domain provider cache and expiration | `B:673-677` |
| `public.brand_shortlist` | Organization/user shortlist items | `B:684-691` |
| `public.circle_community_posts` | Community posts and moderation status | `B:698-706` |
| `public.circle_event_approvals` | Event approval decisions/notes/actors | `B:713-723` |
| `public.circle_event_rsvps` | RSVP/tier/code/status/check-in; unique event/user | `B:730-740` |
| `public.circle_event_status_log` | Event status audit | `B:747-754` |
| `public.circle_events` | Event content, creator/athlete, capacity, status, tiers/page JSON | `B:761-793` |
| `public.circle_members` | Fan membership, consent, interests/saves/progress | `B:800-814` |
| `public.circle_reports` | Community moderation reports | `B:821-827` |
| `public.fan_news_access` | App/country/phone consent; sensitive | `B:834-845` |
| `public.instagram_account_stats` | Instagram profile and aggregate metrics | `B:852-866` |
| `public.instagram_auth` | Athlete/account/page tokens and expiry; sensitive | `B:873-883` |
| `public.instagram_media` | Instagram media and engagement metrics | `B:890-905` |
| `public.live_chat_messages` | Live chat messages/reactions | `B:912-921` |
| `public.live_sessions` | Athlete/creator live-session lifecycle | `B:928-941` |
| `public.onboarding_state` | Profile-keyed onboarding state | `B:948-954` |
| `public.platform_connections` | Platform connections and follower counts | `B:961-972` |
| `public.platform_follower_snapshots` | Dated follower snapshots | `B:979-986` |
| `public.profiles` | Auth-linked display name/avatar | `B:993-998` |
| `public.sponsor_assets` | Sponsor artwork, variants, palettes, provenance/approval | `B:1005-1040` |
| `public.user_roles` | Auth user and `app_role` | `B:1054-1059` |
| `public.youtube_auth` | YouTube access/refresh tokens and expiry; sensitive | `B:1066-1076` |
| `public.youtube_channel_stats` | Channel/athlete aggregate statistics | `B:1083-1093` |
| `public.youtube_videos` | Video metadata and analytics | `B:1100-1120` |

### Relationships migration must preserve

- Athlete-dependent tables generally cascade from `athletes`; registry athlete links use `ON DELETE SET NULL`. Organization/proposal/event dependencies are explicit (`B:1702-1806,1822-1846,1878-1934`).
- `profiles.id` and `user_roles.user_id` reference `auth.users(id)`. Many actor/user UUID columns do not have Auth foreign keys, so UUID preservation cannot rely only on FK discovery (`B:1814,1854-1870,1902-1910`).
- Important unique keys cover fan/bio slugs, one fan app per athlete, registry name, athlete profile key, RSVP code and event/user, news app/phone, user/role, and YouTube channel (`B:1137-1481`).
- Connector uniqueness uses a sentinel UUID for null athlete rows (`B:1561`).
- Cohost/athlete UUID arrays, app-slug relationships, JSON configuration and embedded media URLs require semantic verification beyond FK checks (`B:642-666,761-814`).

## 2. Migration histories and canonical baseline

### Supabase filename order

1. `20260923164059_295c324f-55ba-4e35-a097-691c9acaaf4a.sql`: connectors/snapshots, athletes/themes/links/onboarding/fan apps, live sessions/chat, initial policies/triggers and connector seeds.
2. `20260923164436_fa4e7eed-b123-40a6-a745-bf22d6bb1835.sql`: AI insights and Instagram/YouTube auth/stats/media.
3. `20260930163335_cd411f30-06f9-42ca-b26b-181f115bb849.sql`: news access and update trigger.
4. `20260930163346_a7d58e15-59d6-4914-8928-a4bda522389f.sql`: news-access service-role policy.

### Drizzle journal order

Order comes from `drizzle/migrations/meta/_journal.json:1-160`; the journal does not prove where migrations ran.

| Date (2026) | Migration | Main change |
| --- | --- | --- |
| Oct 19 | `0000_myron_circle_members` | Profiles, signup trigger, membership/posts/reports |
| Nov 11 | `0001_lock_onboarding_and_live_chat` | Narrow onboarding/chat policies |
| Nov 17 | `0002_live_sessions_owner_only_writes` | Owner-only live writes and creator |
| Nov 20 | `0003_circle_events_foundation` | Roles, athlete links/helpers, events/approvals/log |
| Nov 20 | `0004_circle_events_status_log_after` | BEFORE publish stamp and AFTER audit split |
| Nov 20 | `0005_bootstrap_first_admin` | Bootstrap-admin trigger/backfill |
| Nov 20 | `0006_circle_events_experience_fields` | Event experience fields |
| Nov 20 | `0007_circle_event_media_policies` | Event-media storage policies |
| Nov 20 | `0008_circle_event_rsvps` | RSVP, capacity/waitlist/check-in functions/policies |
| Nov 20 | `0009_migration` | Broad creator event CRUD policies |
| Nov 20 | `0010_restrict_live_sessions_read` | Broadcast-only public live reads |
| Nov 21 | `0011_sponsor_asset_library` | Sponsor table, RLS, approval trigger |
| Nov 21 | `0012_sponsor_approved_originals` | Original artwork and approval stamp |
| Nov 21 | `0013_sponsor_logo_variants` | Variant artwork/palette fields |
| Nov 21 | `0014_sponsor_logo_variant_urls` | Variant URLs/source |
| Nov 21 | `0015_sponsor_brand_library` | Provenance/verification and expanded variants |
| Nov 25 | `0016_lock_athlete_writes_and_sponsor_storage` | Manager writes and sponsor storage restrictions |
| Nov 25 | `0017_brand_studio_portal` | Brand portal, proposal workflow/audit/reporting |
| Nov 30 | `0018_brand_identity_and_athlete_registry` | Identity, registry, reporting/conflict RPCs/seeds |
| Nov 30 | `0019_restrict_athlete_registry_reads` | Registry read restrictions |
| Nov 30 | `0020_brand_identity_provider_metadata` | Provider metadata |
| Nov 30 | `0021_brandfetch_asset_cache` | Provider cache, seeds, pg_cron expiry job |

### Canonical recommendation

- `supabase/baseline/README.md:1-8` describes the baseline as the live public structure captured December 2, with public schema → Auth triggers → private buckets → storage policies → separate data restore. Treat this as a **candidate** canonical structure only after live schema diff.
- Baseline files duplicate final migration objects. **Never replay both histories and baseline indiscriminately.** Preserve historical ledgers, then create a reviewed canonical destination stream representing the verified final state.
- `drizzle/schema.ts` is blank although configured as the Drizzle schema source (`drizzle.config.ts:3-9`). It cannot reproduce the backend.
- Baseline excludes application records, auth provider configuration, storage object bytes and pg_cron installation/job state.
- Superseded objects include event audit trigger timing, repeated sponsor approval functions and removed initial public athlete writes. Canonicalization must use final definitions.

### SQL objects

- Enum: `public.app_role = admin | athlete | brand` (`B:40-44`).
- 22 public SQL functions, verified by direct baseline inspection: `accept_brand_invites`, `brand_event_totals`, `brand_org_add_owner`, `brand_proposal_guard`, `brand_proposal_log`, `circle_check_in`, `circle_event_spots`, `circle_rsvp_capacity`, `circle_rsvp_promote`, `create_circle_profile`, `grant_bootstrap_admin`, `has_role`, `is_brand_member`, `log_circle_event_status`, `manages_any_athlete`, `manages_athlete`, `registry_conflicts`, `registry_metrics`, `set_fan_news_access_updated_at`, `set_updated_at`, `stamp_circle_event_publish`, `stamp_sponsor_approval` (`B:51-390`).
- Public triggers cover updated-at, organization owner insertion, proposal guard/log, event publish/log, RSVP capacity/promotion and sponsor approval (`B:1575-1694`).
- Two `auth.users` triggers handle signup profile and bootstrap admin (`supabase/baseline/auth_triggers.sql:1-2`).
- No public views/materialized views were found.
- `pg_cron` is introduced by `0021_brandfetch_asset_cache.sql:1`; UUID defaults use `gen_random_uuid()`. Live extension installation must be queried.

## 3. Roles, grants, RLS and security blockers

- All 38 tables enable RLS (`B:2558-2839`). `user_roles` stores application roles; principals include `anon`, `authenticated`, `service_role`, `postgres`, and `supabase_admin`.
- Broad table/default grants make policies and function authorization essential (`B:3053-3386,3393-3446`).
- Public reads cover published fan/event content, athlete presentation, shared connector catalog and approved sponsor assets. Manager/brand/staff scopes are implemented through membership and role helpers.
- Sensitive auth/analytics/onboarding tables often have no client policy and rely on server-only service-role access.

### Must resolve before calling the migration accepted

1. **Creator event-policy overlap.** Narrow manager policies limit edits by lifecycle, but `0009_migration.sql:1-4` adds broad creator select/update/delete and authenticated insert. PostgreSQL permissive policies combine with OR, so the narrow rules are not an exclusive approval boundary (`B:2204-2225,2283-2297,2551`). Align effective authorization with PlayersTV staff approval before fan connection.
2. **Public privileged service handlers.** `/api/public/fn/$` dispatches publicly (`src/routes/api/public/fn/$.ts:3-30`). Athlete/dashboard handlers use service-role clients and request-body identifiers without a visible JWT/ownership check before writes (`athlete-state.server.ts:55-92`; `dashboard-state.server.ts:15-55`). Add and test server caller authorization; RLS alone does not protect these handlers.
3. **Identity namespace mismatch.** Some connector/snapshot policies compare `auth.uid()` directly to `athlete_id`, while athletes have generated UUIDs and event management uses `athlete_members` (`B:529-546,2148-2197,297-302`). Map semantics before policy parity testing.
4. **Browser-bundled admin credential.** `VITE_ADMIN_EXPORT_SECRET` is sent by browser code as `x-admin-secret`; any value in a `VITE_*` variable is public to clients. Replace with server-authorized calls before treating it as a secret.
5. **Function execute surface.** Some RPCs revoke public execute, but not uniformly (`B:2856-3010`). Review every function's grants and internal authorization.
6. **Legacy client-only auth state.** Legacy dashboard session storage and generic fan membership local storage are not verified Supabase identities (`src/lib/dashboardAuth.ts`; `src/components/RequireAuth.tsx`; `src/lib/fanAppSession.ts`). Exclude them from security equivalence claims.

Other source rules to preserve/review: self-RSVP only for published events, own unchecked RSVP cancellation, host/admin guest lists, pending community posts, anonymous qualifying live chat, and internal host/admin check-in authorization (`B:144-159,2304-2332,2726-2773`).

## 4. Authentication and identity dependencies

Visible code supports email/password sign-up/sign-in and Google through Lovable Cloud Auth (`src/routes/auth.tsx:32-52`). Lovable OAuth tokens are installed into Supabase sessions (`src/integrations/lovable/index.ts:15-32`). Protected server functions validate bearer JWT claims and derive `userId` from `claims.sub`; browser middleware attaches the access token (`auth-middleware.ts:34-109`; `auth-attacher.ts:7-14`; `src/start.ts:28-31`).

Preview/editor session storage and local-storage fallback are environment-specific dependencies (`previewAuthStorage.ts:40-51,114-156`). A hardcoded bootstrap-admin email exists in the source but is intentionally not reproduced here.

**Live unknowns:** actual users/identities, password hashes, enabled providers, OAuth configuration, email/SMTP, redirect allowlists, JWT keys/settings, MFA and sessions. Preserve all auth UUIDs and identity links through database restore; do not recreate users with new IDs. Active sessions do not transfer.

## 5. Storage inventory and portability

| Item | Source evidence / migration impact |
| --- | --- |
| `circle-event-media` | Private bucket, manually created per baseline README |
| `sponsor-logos` | Private bucket, manually created per baseline README |
| Event object keys | `${eventId}/${randomUUID}.${extension}`; first path segment drives policy authorization |
| Sponsor object keys | `${sponsorId}/${uuid}.svg` and `${sponsorId}/${variant}/${uuid}.${ext}` |
| Event persisted media | Builder stores five-year signed URLs in event fields; these are source-project/signature-bound and are not portable object keys |
| Sponsor delivery | Server signs approved variant paths for 3,600 seconds |
| Policies | Sponsor operations admin-only; event media admin/athlete-manager; no event-media update/delete policy appears in baseline storage file |
| Hosted/bundled media | `.asset.json` pointers and external fan-app media also require availability/host migration review |

References: `supabase/baseline/README.md:6`; `storage_policies.sql:1-10`; `_authenticated/circle-events_.$id.tsx:86-98`; `sponsorAssets.functions.ts:43-81`; `sponsorLogoUrl.functions.ts:5-12`.

**Migration action:** obtain a protected object manifest and convert persisted signed/source-project URLs—including URLs nested in JSON—to stable object keys or destination-controlled signing. Verify bytes, metadata, paths and RLS; database export alone does not copy object content. Live buckets, objects, sizes, checksums and settings remain unverified.

## 6. Backend services, schedules and external integrations

### Ten routed TanStack Start services

`athlete-ai`, `athlete-state`, `dashboard-state`, `experience-ai`, `instagram-auth`, `instagram-sync`, `snapshot-followers`, `youtube-auth`, `youtube-post`, `youtube-sync`, dispatched through `/api/public/fn/$` (`src/routes/api/public/fn/$.ts:3-30`).

They cover athlete/profile/theme/publication state, dashboard connector/onboarding state, follower snapshots, AI generation, YouTube OAuth/sync/upload and Instagram OAuth/sync. They deploy with the application host, not `supabase functions deploy`.

Additional server functions cover authenticated event AI drafting, admin invites, sponsor administration/signing, brand identity resolution and public news-consent capture. Each public function needs explicit caller/payload verification.

### Schedule

`expire-brandfetch-artwork-cache`, schedule `17 3 * * *`, deletes expired cache and clears stale Brandfetch artwork/metadata (`0021_brandfetch_asset_cache.sql:15`). Live job installation, timezone and enabled state require verification. A rotating-secret cron helper exists, but no additional deployed schedule was established (`src/integrations/supabase/cron-auth.ts:2-34`).

### Environment/secret names only

| Names | Use |
| --- | --- |
| `SUPABASE_PROJECT_ID`, `VITE_SUPABASE_PROJECT_ID` | Project identifiers |
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` | Browser/SSR Supabase configuration |
| `SUPABASE_SERVICE_ROLE_KEY` | Privileged server client |
| `LOVABLE_DB_MIGRATION_URL` | Drizzle migration connection |
| `LOVABLE_API_KEY` | Lovable AI gateway |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | YouTube OAuth/refresh |
| `META_APP_ID`, `META_APP_SECRET` | Instagram/Meta OAuth |
| `APP_ORIGIN` | OAuth return handling |
| `BRANDFETCH_API_KEY` | Brandfetch API |
| `VITE_LOVABLE_CONNECTOR_LOGO_DEV_API_KEY` | Browser logo connector configuration |
| `LOVABLE_CRON_SECRET`, `LOVABLE_CRON_SECRET_PREVIOUS` | Cron bearer authentication |
| `VITE_DAME_BIO_API_URL` | External fan-app API base |
| `VITE_ADMIN_EXPORT_SECRET` | Browser external admin/export header; must be moved server-side |
| `VITE_BEEHIIV_URL` | Newsletter source |

No values were collected. Actual configured names must be verified by an authorized operator.

### External systems

- Supabase Auth/Postgres/PostgREST/Storage/RPC.
- Lovable Cloud Google Auth bridge and AI gateway; replacement/configuration is required when leaving managed services.
- Google/YouTube APIs and OAuth callback `/api/public/fn/youtube-auth/callback`.
- Meta/Instagram Graph API and callback `/api/public/fn/instagram-auth/callback`. Existing callback deletes prior Instagram-auth rows before insert; preserve or deliberately revise this shared-backend behavior.
- Brandfetch and logo connector/CDN.
- External athlete fan-app admin/analytics/content APIs not implemented in the source repository; ownership/contracts remain open.
- Beehiiv feed/sitemap; development proxy has a hardcoded publication and production CORS/routing needs validation.

## 7. Event, approval, RSVP, ticket and reporting reality

- `circle_events` is the shared event record; fan views consume published rows. The builder autosaves and exposes direct creator status transitions, including publication (`status.ts:17-41`).
- Approval rows are separate (`circle_event_approvals`), but source evidence does not show a universal database prerequisite requiring an approval row before publication. This does **not** yet satisfy the staff-approval-only rule.
- RSVP capacity locks the event row, confirms/waitlists, prevents duplicate event/user rows, and promotes the oldest waitlisted row on confirmed cancellation (`B:179-211,1321`).
- Tickets have unique short codes and host/admin check-in with duplicate check-in protection (`B:144-159`). Cryptographic QR signing and Apple Wallet certificate integration are not established by the source; Apple Wallet is explicitly a placeholder. Treat signed QR validation as a launch requirement/gap, not an existing verified capability.
- Brand proposals have guarded status transitions, audit records and event foreign keys. Reporting RPCs derive event/RSVP/check-in/capacity and registry metrics from database rows.
- Cross-app membership and registry metrics join by app slug. Browser-local Content Studio “scheduled” records do not prove a deployed publishing cron.

## 8. Source-visible records versus live data

Checked-in fixtures include eight connector catalog rows (Instagram, YouTube, TikTok, X, Facebook, Twitch, Spotify, Mailchimp), athlete registry seeds with unverified-partner caveats, and three expiring Brandfetch cache seeds. These are not evidence of working integrations or live commercial relationships.

Actual users/identities/roles, event/approval/RSVP/check-in history, proposals, fan consent/phone data, private registry data, OAuth tokens, connector ownership, objects, published JSON, secrets/jobs/webhooks and external fan-app records require authorized company access. Do not commit or reproduce those records in this fan app.

## 9. Live verification next steps

1. Run `live-inventory.sql` as an authorized operator in an approved low-impact window; store its output securely and sanitize evidence for PRs.
2. Compare live schema, grants, functions/triggers and policies to the December 2 baseline; record drift.
3. Verify actual auth/provider/SMTP/redirect/session configuration and aggregate identity linkage.
4. Verify buckets, object manifests, signed/source URLs and storage policies.
5. Verify configured secret names, external API ownership, schedules and enabled jobs.
6. Resolve the six security/identity blockers above before declaring staging equivalent or connecting real fan writes.
7. Produce the canonical migration manifest and repeatable empty-staging restore only after these comparisons.

The source snapshot establishes structure and code behavior. It does not establish current live state, production readiness, or authorization to migrate/cut over.
