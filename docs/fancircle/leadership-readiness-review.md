# FanCircle by PlayersTV — readiness review and release proposal

**Prepared:** December 7, 2026. **Status:** review only; not authorization to implement, migrate or publish.

## Executive recommendation

Evolve the existing consumer experience into **FanCircle by PlayersTV**, with **Player Circle** as its athlete-led experience category. Keep PlayersTV Admin, Athlete Event Creator and Brand Studio separate and connected to the same company-owned backend. Preserve the approved event cards, athlete presentation, animations, event details, sponsorship, RSVP and ticket screens rather than rebuilding them.

The investment in event presentation and internal workflows is reusable. The broader social network is **not already operational**: community activity is largely sample data or device-local interaction, and this extracted fan app deliberately has no connected backend. Finish the controlled staging reconstruction and security checks before enabling real fan writes; then add social capabilities as reviewed, additive extensions.

**No changes made by this review:** app screens, source project, live database, production, current users, deployment, backend connection, canonical baseline SQL or migration history. FanCircle Staging reference `lzbqhvlrohxjujtnuyle` is supplied by the company; its live state has not been independently queried here. The prepared schema candidate remains outside active migrations and has not been linked or applied.

### Evidence and limits

- Reviewed the supplied leadership direction, current fan code, the read-only Homecoming Gathering Guide snapshot at `2a7a66bd829b93789bce966253441e6a3870964f`, the source inventory, prepared staging package and restaurant watch-party architecture.
- The schema candidate documents 38 public tables, 22 public functions, 18 public triggers, 94 public policies, two Auth triggers and six storage policies. These are **source/package facts**, not proof of live migrations or working production features.
- Current runtime checks are recorded in the verification section below. They validate presentation and preview behavior, not signed-in persistence or staging readiness.
- Reviewed the supplied `ChatGPT Image Dec 6, 2026, 08_11_31 PM.png`: three phone references for Fan Feed, a fan profile and a circle detail. These establish the visual direction; a Discover screen and private/settings variants are not shown and remain design-review items.
- See [source inventory](../migration/source-backend-inventory.md), [staging restore package](../migration/staging-package/README.md) and [watch-party architecture](watch-party-architecture.md) for detailed evidence.

## 1. What exists and actually works

“Works here” means a current fan interaction, not a production service. “Source-backed” means code and database structures exist, but require staging verification.

| Requested capability | Existing investment | Honest readiness |
| --- | --- | --- |
| Athlete-led sponsored experiences | Original `CircleEventCard`, `SponsorLogo`, `EventExperience`, six recovered sponsor design previews | Cards open preserved event details, perks, schedules, FAQ and ticket sections. Preview content is not a restored published event or commercial confirmation. |
| Event discovery | Sponsored rails; source published-event query; filters and community map | Presentation/filtering exists. Current map/community listings are samples; authoritative discovery awaits connection. |
| Fan authentication | Email/password and Google screens; source Auth/profile trigger | Current client is disconnected. No real account creation/sign-in is verified in this fan app. Source Google bridge must be replaced/configured for the company backend. |
| Fan profile foundation | Source `profiles` with Auth-linked ID, display name and avatar | Useful identity base, not the requested complete social profile. No persistent handle, bio or fan follow graph established. |
| Legacy fan membership/preferences | `circle_members`, `useCircleMember`, source consent/interests fields | Backend-shaped legacy app membership exists in source. Current community join/leave/preferences are device-local; these are not arbitrary user-created circles. |
| Community posts/reporting | Source `circle_community_posts` and `circle_reports` | Text-post/moderation foundation exists. Current group discussion uses hardcoded posts. No end-to-end persistent FanCircle feed proven. |
| Event creation | Original builder with Basics, Media, Tickets, Rewards, Page, Sponsors, autosave and live previews | Preserve in Athlete Event Creator; not exposed in this fan app. Source persistence paths exist, but effective publishing permissions need correction and tests. |
| Staff approval | Event approvals/status log, roles and management relations | Source-backed foundation; broad overlapping policies and creator transitions mean staff-only publication is **not yet guaranteed**. |
| Brand Studio | Original organization membership, proposals, registry, status workflow, sponsor assets and reporting RPCs | Preserve in separate Brand Studio/Admin apps. Source-backed, not extracted or end-to-end verified here. Some audience/market presentation remains illustrative. |
| RSVP/waitlist/check-in | Source RSVP uniqueness, row-lock capacity/promotion, code-based check-in | Valuable foundations; current sponsor RSVP returns a preview notice. No real reservation or ticket issued here. |
| Ticket presentation | QR display, ticket animation, calendar action | Presentation preserved. Signed QR verification is a gap; Apple Wallet and paid-ticket processing are not operational. |
| External sharing | Community share-sheet/clipboard code | Browser sharing primitive exists. Stable authorized links, referral attribution and cross-device destination fidelity still need implementation/testing. |
| Restaurant watch parties | Documented versioned terms, venue confirmation, allocation and atomic RSVP design | Architecture only. No live restaurant approval, booking or seat commitment implemented. |

No persistent social or booking feature is classified as working solely because its screen renders or a table exists.

## 2. Mockups, demos and missing capabilities

### Existing demo behavior

- `playersTvCommunity.ts` explicitly marks members, activity, cities, groups and events as sample data.
- `communityPrefs.ts` stores community RSVP selections, saved items, groups, membership and alerts in local storage. These are neither tickets nor authoritative membership.
- `AthleteProfile` toggles Follow in component state and increments a sample follower total. Reload/cross-device behavior does not represent a social graph.
- `GroupDetails` contains a hardcoded discussion and sample member count; Join/Leave updates local choices.
- “Near You” begins at sample Waco coordinates and optionally requests a one-time browser location. It is not account-based personalization or a real venue inventory.
- `PublishedCircleEvents` deliberately falls back to sponsor previews while `BACKEND_CONNECTED` is false. `FanEventContent` does not reserve those previews.
- Paid tiers, giveaways, benefits, sponsor appearances and venue illustrations must not become launch claims merely by being present in preserved designs.

### New work, not a cosmetic switch

Unique handles, biographies, team preferences, real follows/counts, For You/Following feeds, user photo posts, likes/comments, arbitrary user-created circles, circle roles/invitations, private-access enforcement, referral attribution, restaurant approval and organizer publishing need real shared-backend implementation.

**Release rule:** remove or replace sample totals and local “going/joined/following” states in every launched path. Preview screens may remain only in clearly designated, non-transactional preview contexts. Never silently import local sample choices as real memberships or RSVPs.

## 3. Reuse and preservation map

| Existing piece | Proposed reuse | What changes |
| --- | --- | --- |
| `CircleEventCard`, `SponsorLogo`, sponsor asset mappings | Player Circle rail and Discover/event references | Bind to real approved event/sponsor records; preserve visual treatment. |
| `EventExperience` | Existing athlete event destination | Preserve artwork, layout, schedule, FAQ, offers and ticket sections; change outer navigation, not the approved event design. |
| `FanEventContent`, `TicketQr`, pending-RSVP intent | Fan registration and ticket journey | Retain presentation, replace disconnected transport, implement server-authorized operations and signed-ticket validation. |
| `AthleteProfile`, avatars, community photography | Athlete views inside FanCircle | Keep approved athlete appearance; replace fixture counts/Follow and event list with authorized records. Fan profile screens follow the new approved mockups. |
| Group cover, group rows and event references | Circles directory and circle detail | Reuse visual primitives where compatible; replace static discussion and local membership with Posts/Events/Members views. |
| Existing event builder | Separate Athlete Event Creator | Preserve fields, autosave and preview; enforce lifecycle and staff approval centrally. No consumer dashboard exposure. |
| Brand proposal workflow and sponsor library | Separate Brand Studio and PlayersTV Admin | Preserve commercial process and approved asset provenance; bind to the same event IDs and permissions. |
| Existing event/RSVP/status/approval tables and functions | Shared experience, capacity and audit system | Add social/venue relations; do not create another event or attendance ledger. |
| Sports catalog, city selection, filters | Preference onboarding and Discover | Use licensed/approved catalog data; deterministic relevance before advanced recommendations. |
| Existing buttons, dialogs, tabs and tokens | New approved FanCircle shell | Preserve interaction conventions and accessibility; adapt semantic tokens to the supplied black-header, white-content, red-action reference. |

The community globe is optional secondary discovery, not the primary social feed, and must not delay the minimum release. Unrelated athlete fan-app templates remain unexposed.

## 4. Proposed navigation and user experience

Mobile: four persistent navigation destinations. Desktop: the same four destinations in a stable side navigation. Search, notifications and composing are actions, not competing primary destinations.

| Destination | First view | Main journey |
| --- | --- | --- |
| **Feed** | For You / Following | Read real text/photo posts, open author, like/comment/report, share a post, open its circle or original event. Compose with optional circle and event reference. |
| **Discover** | Relevant upcoming experiences; All / FanCircle / Player Circle filters | Select city and filter teams, athletes, category and date; open original approved event page; sign in if needed; RSVP and read back one ticket. |
| **Circles** | My Circles / Explore | Find or create a team, university, athlete, city or interest circle; join or request membership; open Posts / Events / Members; share the original event link. |
| **Profile** | Fan photo, handle, bio, interests and real counts | Edit profile and preferences; followers/following, own posts, joined circles, saved experiences and tickets; privacy/account controls. |

### Core journeys

1. **New fan:** sign up → confirm identity → choose a unique handle, teams/interests and city → Feed. Email remains the sign-in credential; handles are public identity, not an anonymous email lookup.
2. **Experience:** Feed/Discover/Circle event reference → existing `/e/:id` destination → sign in without losing intent → eligible RSVP → ticket/waitlist read back from the backend. Every entry point resolves the same ID.
3. **Community:** Explore → circle detail → public join or private membership request → permitted posts/events → invite using a permission-aware link.
4. **Watch-party host:** originating circle → choose game and potential venue → request allocation and accept terms → manager confirmation → eligible organizer publication → fans RSVP. Pending or merely confirmed-but-unpublished bookings cannot accept RSVPs.

Proposed future URLs are `/feed`, `/discover`, `/circles`, `/circles/:slug`, `/u/:handle` and `/posts/:id`, retaining `/e/:id`. These are a design proposal, not newly created links/routes. Each new destination gets its own URL and permission-aware reload/deep-link behavior. Existing public links need explicit compatibility testing; no consumer URL cutover occurs in this review.

City selection works without location permission. Optional one-time location is only for the requested nearby search; denial has a usable city fallback. No background tracking, contact import or implied permission to publish to external social networks.

### Supplied visual reference

Preserve the reference's black FanCircle brand header, white content surfaces, red selected tabs/actions, clear black typography and four-icon bottom navigation. Feed shows For You/Following, author photo/handle, a photo post, engagement actions and an associated-circle row. The profile shows a city cover, overlapping avatar, bio, real followers/following and circle list. Circle detail shows a venue/community cover, visibility/member summary, Joined control, Posts/Events/Members tabs, composer and compact event reference with RSVP.

Do not rebuild the original sponsored event detail to look like a social post: the compact reference opens the preserved premium event destination. Maya Johnson, Chicago venue imagery, 248 followers, 96 following, 142 likes, 27 comments, 32 going and the conflicting 128/129 circle-member examples are illustrative. They neither seed records nor establish booking confirmation. The member total must agree everywhere from one active-membership query; “32 going” is attendance, not remaining seats. A feed post saying a spot was saved cannot open RSVP without the venue-confirmation/publication gate. Use approved individual assets or separately approved imagery during implementation, not a screenshot of the three phones as app UI.

## 5. Proposed database extensions — technical design, not SQL to apply

Keep the source baseline immutable while reconstructing staging. Reconcile live drift first; security corrections and FanCircle extensions are separately reviewed migrations **after** parity. Names below are proposed, subject to contract reconciliation.

### Existing tables to extend or bridge

| Existing table | Proposed change / compatibility requirement |
| --- | --- |
| `profiles` | Add normalized unique handle, bio and privacy status. Preserve `id → auth.users` and existing display/avatar fields. Backfill legacy identities deliberately; public fields and private settings must have separate access-safe projections/records. |
| `circle_members` | Keep legacy app-slug membership, consent and saved/progress history. Explicit mapping to new circle membership if approved; do not reinterpret app membership as permission to join every community. |
| `circle_community_posts` | Extend with nullable `circle_id`, audience, edited/deleted metadata and media/event relations; retain legacy `app_slug` compatibility during transition. Resolve existing NOT NULL app-slug and status behavior rather than inventing a second source for posts. |
| `circle_reports` | Preserve old post reports; extend via a compatible report target model for posts/comments/profiles/circles and staff case handling. Validate target identity, reporter scope and private report visibility. |
| `circle_events` | Preserve one canonical ID, content, approvals and sponsorship fields. Add experience family/host context as needed. Current `athlete_id` is NOT NULL: community-only events need a reviewed conditional host constraint and nullable athlete relation, not a dummy athlete UUID. Athlete events retain valid athlete/manager links and staff approval. |
| `circle_event_rsvps`, approvals/status log | Extend eligible-event checks to venue-confirmed published bookings and private membership. Retain uniqueness, atomic allocation and existing attendance history; review tier quantities and signed QR lifecycle. |
| `user_roles` | Keep global roles separate from profiles. Circle/venue-scoped authority belongs in verified membership/access relations; fan sign-up never grants staff or Host powers. |

### New social and discovery relations

| Proposed table(s) | Essential fields/constraints and purpose |
| --- | --- |
| `fan_preferences`, `fan_team_interests`, `fan_athlete_interests` | Auth user FK, selected city, consent/preferences, team/athlete FKs; unique user/interest pair. Keep private preferences out of public profile responses. |
| `fan_follows` | Follower/followed profile FKs, pending/accepted state, timestamps; unique pair, no self-follow. Only accepted readable relationships count. Private accounts require explicit approval. |
| `fan_blocks` | Unique blocker/blocked pair; deny unauthorized interaction and visibility consistently across feeds, search, shares and notifications. |
| `fan_circles` | ID, unique slug, type, name, description, cover object key, visibility/join policy, creator, lifecycle. Distinguish public discovery from private content access. |
| `fan_circle_memberships` | Circle/profile FKs, pending/active/banned status, scoped member/moderator/organizer authority, joined timestamp; unique circle/user. Prevent self-promotion and loss of the last organizer. |
| `fan_circle_invitations` | Circle, inviter, hashed token, expiry, allowed uses, redemption/revocation; acceptance validates current membership policy. Public share links do not grant private access by themselves. |
| `fan_post_media` | Existing post FK, owner, storage object key, sort order, processing/moderation status. Authenticated upload with validated MIME/size, ownership and audience; no private photo leaks. |
| `fan_post_likes`, `fan_post_comments` | Post/author FKs; unique post/user like, comment body/status/timestamps. Server permission checks, duplicate-request protection and counts derived from visible active rows. |
| `fan_post_events`, `fan_circle_events` | Unique post/event or circle/event FK pair to **existing** `circle_events.id`. Sharing references an event; it never copies event content/capacity into another event row. |
| `event_tags`, `event_tag_links`, `fan_saved_events` | Controlled discovery categories and unique existing event/tag or user/event pairs. Team/athlete/city/date filtering stays tied to the canonical event. |
| `fan_referrals`, `fan_share_links` | Scoped destination, referrer, expiring attribution token and consent-qualified redemption; no unrestricted tracking, private-content leakage or contact upload. |
| `fan_moderation_actions`, `fan_notification_outbox` | Restricted actor/action/target audit and idempotent delivery jobs. Reports/actions are staff/scoped-moderator-only; queued delivery is not proof of reservation state. |

Start For You with an explainable query using selected interests, circle membership, city and recency. Following uses accepted follows plus audience/moderation checks. Use keyset pagination and deterministic tie-breaking; do not require AI recommendation infrastructure for the first release.

### Watch-party relations — reuse the existing design

`venues`, `venue_rooms`, `venue_manager_access`, `watch_party_requests`, `watch_party_terms_versions`, `venue_bookings`, `event_watch_parties` and `booking_audit` provide direct restaurant approval. Store game/provider ID, kickoff/time zone, room, interval, accepted terms version and confirmed allocation. The event extension is one-to-one with the canonical event. Confirmed room intervals must not overlap; request/version confirmation is idempotent. Reuse the existing RSVP/waitlist ledger, not a new watch-party attendance table. Details and test cases remain in the [watch-party architecture](watch-party-architecture.md).

### Future business capabilities — not a launch migration

Later configurable `host_programs`, `host_entitlements`, `commercial_terms_versions`, commission/revenue-share ledgers and payment/payout references can support approved programs. Do not launch charges, infer prices from illustrations or hardcode planning percentages. Version effective terms and entitlements before any future billing.

### Security and configuration requirements

- Explicit grants, RLS and server-side actor checks for every new relation/operation. No roles in profile fields or local storage; no public access to private circles, requests, attendee lists, tokens or contact details.
- Replacing broad legacy policies is necessary where permissive policies would OR together and bypass new privacy/approval checks. A new restrictive-looking screen does not fix database access.
- Counts use authoritative accepted/active/visible rows. Any optimized aggregate must be transactionally maintained and reconciled; clients cannot set follower/member/attendance totals.
- Reuse private event/sponsor buckets; propose policy-controlled avatar, post-media and circle-cover buckets in the company backend. Store portable object keys, authorize delivery and remove sensitive photo metadata; final visibility/limits need review.
- Company-owned Auth/provider/SMTP, redirect allowlists, password recovery, verification, rate limiting, upload limits, signed tickets and isolated notification configuration require staging tests. No credential is requested in chat.
- Feature flags gate both UI and write eligibility for unfinished social/watch-party capabilities; they do not replace authorization.
- No social extension is folded into the 38-table parity verifier. First pass source parity; then use separately versioned extension checks.

## 6. Development order and dependencies

| Stage | Work | Entry dependency / exit evidence |
| --- | --- | --- |
| **0 — Review approval** | Agree platform hierarchy, approved mockups, release scope, privacy and business owners | Leadership approves this proposal; backend repository/access identified. No implementation yet. |
| **1 — Reconstruct staging** | Authorized live-source diff, canonical baseline PR, empty-target preflight, approved schema-only restore | Source untouched; parity verifier/lint, migration ledger and sanitized reconciliation pass on FanCircle Staging. No schema apply until plan and checks are approved. |
| **2 — Make preserved event flows safe** | Resolve source authorization/approval/identity/bootstrap-admin/media gaps; isolated identity/data/storage plan; Auth; event discovery, RSVP, waitlist and signed tickets | Authenticated cross-role tests and real staging event → RSVP → read-back ticket → check-in pass. Staff-only publication proven. |
| **3 — Identity and social foundation** | Additive profiles/preferences/follows/blocks/circles/membership/media/reporting contracts | Unique-handle races, privacy/RLS, ownership and storage tests pass with real staging accounts. |
| **4 — FanCircle web shell and feed** | Approved Feed/Discover/Circles/Profile screens; persistent posts, likes/comments, invitations, original-event references | Real multi-account/cross-device read-back, counts and moderation verified. Existing premium event design regression checks pass. |
| **5 — Bounded web pilot** | Public-circle pilot, simple relevance, sharing, support/moderation and operational review | No demo counts or fake joined/going states; accessibility, privacy, recovery, load and rollback acceptance. Explicit deployment approval required. |
| **6 — Direct-approval watch-party pilot** | Allowlisted venue/organizer workflow, immutable terms, room allocation, notifications and cancellations | Manager confirmation, publication and concurrency suite pass; operational venue/cancellation decisions resolved. Feature flag remains off outside pilot. |
| **7 — Later programs/integrations** | Private-circle expansion, richer ranking, Host/payment programs, provider/social integrations, native clients | Separate business/security approvals and demonstrated web adoption. |

Stages 3–4 can be designed while the migration is reviewed, but cannot be represented as live functionality before their backend gates pass. February 1, 2027 remains the earlier target, **not a verified commitment to the expanded scope**. Set calendar estimates after source drift, team capacity and approved mockups are known; use release gates rather than promising all requested features on that date.

## 7. Achievable minimum viable web release

**Recommend a bounded, mobile-first FanCircle pilot**, not a complete social network plus monetization launch:

- Four approved destinations: Feed, Discover, Circles, Profile.
- Real fan accounts with unique handles, avatar, bio, chosen teams/interests/city and own profile controls.
- Real follows/counts; text and photo posts; basic likes/comments, sharing, reporting, blocking and moderator tools.
- For You based on explicit preferences and recency; Following based on accepted follows.
- Public circle creation/joining with authorized organizers/moderators, real member totals and Posts/Events/Members.
- Discover includes approved Player Circle experiences and any eligible FanCircle experiences using the same event IDs.
- Preserved athlete/sponsor event destination and real free RSVP, waitlist, cancellation and signed ticket/check-in after staging verification.
- Shareable event/circle/profile/post links, mobile share-sheet/clipboard fallback and minimally scoped, consent-aware attribution.
- No launched Host fee, restaurant commission, payout, paid membership or paid ticket checkout. No sample engagement totals in public paths.

Private accounts/circles are not a decorative toggle: expose them only after their complete access/follow/join/invite/media behavior passes tests. A public-only pilot requires explicit leadership agreement and clear privacy disclosures; otherwise private-access work moves into the minimum release and changes its schedule. Restaurant watch parties are a separately approved limited pilot, not an implied prerequisite for reconstructing the backend.

## 8. Stage for later development

- Automated reservation-provider integration; instant bookings; multi-provider reconciliation.
- Paid Host programs, commissions, revenue sharing, subscriptions, paid exclusive access and payouts.
- Advanced recommendation models, large-scale trending, richer content formats and broader notification delivery.
- Direct publishing to Instagram, Threads or X only after provider permission review; link sharing works without those publishing APIs.
- Native iOS/Android clients, background location and contact discovery. Current work remains web-first; those privacy-sensitive capabilities need separate consent design.
- Apple Wallet passes after certificates, issuance/security and device validation; QR rendering is not Wallet readiness.
- Expanded private-community capabilities if excluded from the approved pilot, larger venue rollouts and sophisticated organizer analytics.

Preserve dormant original features without suggesting they are available or charging for them.

## 9. Test and release verification plan

Use isolated staging users A and B, a private-account owner, circle organizer/moderator, venue managers for two venues, athlete manager, brand member and PlayersTV staff. No current live user is used for destructive testing; approved test fixtures belong in the company staging/test environment, not this disconnected fan app.

| Area | Concrete acceptance scenarios |
| --- | --- |
| Identity | Competing sign-ups for the same normalized handle result in one owner; Auth UUIDs preserved; verification/recovery works; sign-out removes access; fan cannot set global/scoped privileges. |
| Follows/privacy | A follows B, refresh and second device read one accepted relation/count; repeated request does not add another; unfollow reverses it. Private follow is pending until approved. Blocked/unauthorized users cannot read protected content via direct links, query APIs or media URLs. |
| Posts/engagement | A creates real text/photo post, B reads it in permitted feed, likes once despite retry, comments and shares; all screens agree on readable counts after reload. Deleted/hidden/private posts disappear from feeds and shares. Upload failure does not publish broken media; invalid MIME/ownership rejected. |
| Membership | One join per user/circle; private request and invitation do not bypass approval; revoke/expiry/use limits enforced; organizer cannot promote unrelated users; regular fan cannot self-promote; leaving/banning updates counts and access; last-organizer policy enforced. |
| Moderation | Report targets resolve correctly, reporters cannot read staff notes; scoped moderator can act only in their circle; removal/appeal policy has an audit; spam/rate limits do not alter legitimate counts. |
| Discovery | Selected teams, membership, athletes, city, categories and dates change authorized results; permission denied uses city fallback; no persistent tracking. Feed/Circle/Discover references one event ID; pagination creates no duplicates. Archived/cancelled/private/unapproved events do not leak. |
| Event approval | Athlete/manager/brand attempts to publish through UI, direct table update and RPC all fail without required staff approval. Staff approves/publishes one event; sponsor assets remain approved and scoped. |
| Watch-party booking | Pending, counteroffer, stale terms and confirmed-but-unpublished requests reject RSVP. Confirmation requires manager venue scope and current accepted version; repeat confirmation creates one allocation; overlapping room commitments rejected; game-time change rechecked. |
| RSVP/capacity | Confirmed-and-published allocation 45 with 32 confirmed returns 13 available everywhere; same fan retry leaves 32 unchanged. Two fans race for place 45: exactly one confirms, one waitlists, never 46. Cancellation releases/promotes exactly one eligible entry deterministically. |
| Cancellation/tickets | Venue cancellation closes RSVP and queues idempotent notifications; history preserved. Ticket belongs to correct event/user; tampered/expired/wrong-event QR rejected, duplicate check-in does not increment attendance. Cancelled tickets cannot check in. |
| Sharing | Shared event resolves the same record and availability on another device; private links never expose private data; expired invites fail safely; cancelled mobile share is not a successful referral; external API errors do not fabricate publication. |
| Preservation/operations | Compare original cards/details/athlete views at phone and desktop sizes; keyboard, reduced motion, screen reader, slow/offline recovery; real multi-account read-back, load/concurrency, logs free of secrets, backup/restore rehearsal and rollback owner. |

**Release evidence required:** reproducible automated permission/constraint tests, real signed-in staging browser journeys, screenshots for approved design parity, authoritative row/count read-back, migration/data/storage reconciliation and named acceptance owners. Source-level tests and screenshots alone do not prove a working booking/social system.

### Verification performed for this review

The current source confirms a deliberately disconnected client, sponsor-preview branches, local community preferences, in-memory Follow, hardcoded group posts and existing source builder/brand workflow. A fresh phone-sized browser opened `/` and clicked Join the Community, exposing the original provider-choice screen with no page errors. This is a presentation check, **not successful sign-in**; the disconnected flow did not reach sponsored cards in this run. Previously recorded sponsor comparisons are historical evidence, not fresh staging validation. The routing test and six migration-package tests passed (7 total). Current preview diagnostics report build OK. No live-source or staging query was performed; no account, RSVP, venue booking or production record was created.

## 10. Decisions leadership must finalize

| Decision | Blocks |
| --- | --- |
| Finalize Player Circle category label and approve missing Discover/private/settings variants against the supplied three-screen reference | Remaining shell design and naming; not safe migration preparation. |
| Define pilot scope and whether February 1 covers events-first or broader social capabilities | Delivery estimate and launch acceptance. |
| Public/private account and circle defaults, private search visibility and follow/join approvals | Privacy schema, queries, sharing and minimum release scope. |
| Handle rules, rename/reuse policy, reserved athlete/team identities and verification authority | Profile migration and identity rollout. |
| Circle organizer eligibility, moderator powers, last-organizer transfer, official vs fan-created communities | Community governance and authorization. |
| Content guidelines, age/minor rules, moderation owner, reporting/appeal response and retention/deletion policy | Safe user-generated-content launch. |
| Game-data ownership/licensing, first venues/cities, manager onboarding and operational support | Restaurant pilot. |
| Venue/fan cancellation, deposits/minimums, notification obligations and waitlist promotion policy | Confirmed booking launch; no invented final economics. |
| Host eligibility and future membership/access fees, commissions and revenue-share terms | Future billing only; all planning amounts remain provisional. |
| Location consent, referral attribution/retention and external social API permissions | Personalized sharing/location rollout. |
| Verify ownership/access of the currently connected GitHub repository, plus migration approvers, security owner and deployment/rollback owner | Reviewed baseline PR, authorized staging restore and connection. The company instructed us to use the current repository; no separate repository is requested. |

**Repository decision:** use this currently connected repository for the prepared baseline as requested. Its canonical schema candidate, manifest, hashes and preflight/verifier are already tracked in Git under `docs/migration/staging-package/`. Keep them outside active migration paths until approval. Local remotes identify Lovable's repository transport, not the external GitHub organization/repository URL, so PlayersTV ownership, GitHub synchronization and review permissions are not independently verified here. No other repository was created, no remote changed and no push or migration was run.

**Next safe milestone:** complete the authorized source diff and baseline review for FanCircle Staging; resolve release/privacy decisions and remaining reference screens in parallel. No migration application or app connection is implied by approving a visual direction.