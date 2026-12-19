# Current smoothness review (December 19)
- [x] Reduce unnecessary card-hover and offscreen sliding-row work; preserve glass effects and continuous visible drift.
- [x] Steady scrolling, swipe direction handling and page entry without changing designs or features.
- [x] Desktop/phone-sized navigation, hover, live-score drift and swiping checked; motion tests passed. Physical phones and live sports-provider responses not checked.

# FanCircle consumer platform — open items

Home carousel refinement (December 14):
- [x] Smooth mouse-tracking tilt with a stable hover target and damped movement; all four cards, edge hover, reset, reflections and navigation checked at 1280×1800, 877×780 and phone size; not published
- [x] Taller glass cards, larger captions, stable horizontal drag/swipe, looping and previous/next controls
- [x] Verify repeated desktop drags and phone-emulated swipes both ways, arrow navigation and card taps; physical phones not checked; not published
- [x] Subtle silver/lavender glass rims and mirrored floor reflections from the owner's close-up reference
- [x] Add and verify direct two-finger horizontal trackpad navigation without capturing vertical scroll or pinch zoom; desktop simulation and phone-sized browser checks passed, physical trackpad not checked

Home top redesign (December 13):
- [x] Header, finger-following 3D carousel, continuously sliding Live Now, Your Next Game and floating navigation above the unchanged feed; swipes, looping and navigation checked at phone size; not published
- [ ] Real photos for the Watch Parties, Restaurants & Bars and Fan Circles cards wait on the owner; Fans Going totals and ticket sales wait on connected accounts

Mobile intro recovery:
- [x] Reproduce repeated stalled playback events trapping entry; use actual progress and an absolute deadline
- [x] Verify stalled entry releases into the feed and normal playback/re-entry at three screen sizes stays intact; 19 tests pass; not published
- [x] Keep the splash mounted so Enter starts a connected, visible video without moving it during navigation
- [x] Verify entry, completion, replay and tab navigation at 372×760, 390×844 and 877×780; 17 focused tests pass; physical phones not tested; not published

Website password gate:
- [x] Securely collect the shared password and generate separate session encryption
- [x] Add server-checked entry before landing and direct pages, without a database or company-backend changes
- [x] Verify wrong password, successful landing entry, refresh and direct-page protection on desktop and phone; not published

RSVP and Wallet presentation:
- [x] Refine the RSVP confirmation and open a modern event-pass preview after registration
- [x] Add an Apple Wallet-style preview without issuing unsigned or fake Wallet passes
- [x] Verify registration → pass → QR download → My Events and removal on mobile and desktop
- [ ] Real Apple Wallet delivery waits on company backend connection and an Apple Pass Type ID signing certificate; no backend changes authorized here

Team profile preview:
- [x] Shared team identity and asset catalog with honest pending states
- [x] Profiles, team directory and cross-app links
- [x] Separate team follows, personalized content and multi-community associations
- [x] Tests and mobile/desktop interaction checks; not published

Six-screen reference preview (December 7):
- [x] Cinematic Home and unified Discover with exclusive access gates
- [x] Watch-party details and Host workflow, without unapproved prices or real bookings
- [x] Free searchable communities with session-only create/join/manage
- [x] Athlete-led Unlock screen; preserve intro, source event screens and phone dimensions
- [x] Verified 372×760 mobile and 877×780 desktop intro, unlock, community creation, restaurant approval → publish → RSVP preview; 46 focused tests passed; not published

Final cinematic video splash (automatic opening approved):
- [x] Replay on every landing Enter FanCircle click, including after Back; remove Skip Intro and volume controls while retaining original sound
- [x] Enable the original intro soundtrack, with mute/unmute and muted fallback when browser sound autoplay is blocked
- [x] Keep the original video contained inside the same iPhone screen for app entry and direct intro preview; preserve aspect ratio without zoom or cropping
- [x] Move intro after Enter FanCircle; verify landing → click → original video → feed on 372×760 mobile and 877×780 desktop, without tab replay; 11 focused tests pass
- [x] Save the exact supplied MP4 as a project asset; replace the generated preview at /brand-intro-preview
- [x] Full-screen aspect-preserving muted inline autoplay, session guard, skip, reduced-motion bypass and bounded failure/stall exit
- [x] Verify exact 372×760 mobile playback, automatic feed entry, tab navigation, session bypass, skip, reduced motion and failed-video exit; 13 focused tests pass
- [x] Enable the supplied video automatically when FanCircle opens; remove FanCircle's generated opening and globe-preview code/button
- [x] Verify fresh-session opening at / and /feed at 372×760, automatic completion, tab navigation, refresh, reduced motion and video failure; 15 tests pass
- Player Circle's original intro and all backend work remain unchanged; no publishing requested

Frontend-only redesign (approved uploaded brief):
- [x] Restore Player Circle landing; matching FanCircle landing and dark glossy theme; desktop/mobile entry and social navigation verified
- [x] FanCircle shell, Feed, Profiles, Communities, Discover and invitations (isolated session previews)
- [x] Premium entry, typed membership presentation and preserved athlete/event/ticket design previews
- [x] Watch-party organizer and role-specific restaurant workflow previews (no real bookings)
- [x] Mobile/desktop flow checks, 26 rule/routing/safeguard tests and integration summary in docs/fancircle/frontend-redesign-delivery.md
- [x] Larger, taller FanCircle and Player Circle iPhone frames; pink preview strip removed; phones stay full-screen
- No backend, authentication-provider, internal-app or staging-package changes in this workstream

Leadership review preparation:
- Completed ten-part FanCircle readiness assessment and proposed release plan; no app implementation
- Product direction approved; prepared exact staging next-actions deliverable separating company actions, safe offline work and connection verification. Restore/deployment approval remains withheld
- Reviewed supplied three-screen FanCircle mockup and incorporated its visual direction; Discover/private/settings variants await approval
- Currently connected GitHub repository verified by the company owner on December 7; use that repository, with no replacement or reconnection. Prepared baseline already tracked

Completed preparation: read-only source inventory, canonical-history assessment, staging/cutover/rollback runbook, company-access checklist, live inventory script, and separate FanCircle architecture.

Open migration tasks:
- Completed audit-only preservation (31 files), stronger preflight/inventory/verifier, catalog comparator, search-path portability correction and offline tests (13 SQL + 9 project tests); remote inventory/preflight wait on authorized database access
- Verify live backend inventory, identities, records, buckets, secret names, and schedules with authorized company access
- Resolve source event-approval overlap, public privileged-handler authorization, athlete/auth UUID semantics, browser-bundled admin credential, and signed-media portability before real fan writes
- Move the already tracked baseline through the verified connected repository's reviewed change process; authorized migration review remains required
- Complete the authorized live-source schema diff and resolve every difference before approving staging application
- Dry-run and test the prepared canonical baseline on empty FanCircle Staging (`lzbqhvlrohxjujtnuyle`) only after restore-plan approval; no migration has been linked or applied
- After staging verification, connect real Auth/events/RSVP/tickets, then build persistent social foundation, then unified Discover with All/FanCircle/Player Circle; watch-party pilot stays separately approved and feature-flagged

Waiting on the company-owned backend migration (Architecture v3 F01/F02, R01, Q01):
- Connect published events + discovery (`/e/:id`) to company staging backend
- Atomic RSVP / waitlist and signed QR tickets via server operations
- Fan sign-in and return-to-event (`/auth`)
- Published athlete fan apps (`/app/:slug`, `/fan-app/:slug`) and bio links
- External content APIs (videos/news/live) need `VITE_DAME_BIO_API_URL` confirmed
- Replace temporary substitute for `curry-landing.png` (transfer from source failed)
- Optional cleanup: remove unused athlete templates (Dame, Sloane, Myron, generic) from shared renderer code once safe
- Visual-regression evidence desktop + mobile vs source

Connected Discover event discovery:
- [x] Match the uploaded three-phone reference with Calendar, Explore and Map views
- [x] Share one event catalog, filters and canonical event destinations across all views
- [x] Add interactive nearby-event map, glass preview and list/map switching
- [x] Preserve sponsor cards, community journeys, restaurant booking and Players Circle unlock gates
- [x] Verify Calendar/Explore, premium unlock, sample-data labels, mobile/desktop layout and all 80 tests; frontend only, not published
- [ ] Validate live Google Maps rendering on an authorized preview origin; sandbox Maps testing is unsupported

Team registration and QR passes:
- [x] Enable unofficial team-event registration previews and shared My Events plans
- [x] Resolve generated per-team event IDs in My Events without duplicating catalog records
- [x] Generate scannable, downloadable QR previews for Going only; never valid admission credentials
- [x] Test registration, QR generation, waitlist exclusion and mobile/desktop flow; not published

My Events:
- [x] Add dedicated Going and Waitlist destination linked from Home and Profile
- [x] Share RSVP state between event details and My Events across navigation
- [x] Keep registrations session-only previews; no tickets, attendance or reservations
- [x] Test RSVP updates, empty states and mobile/desktop navigation; not published

Profile event collection and rewards:
- [x] Add past-event memory cards using canonical event IDs and premium destinations
- [x] Add creative collectible milestones at 1, 3, 5 and 10 verified events
- [x] Keep sample attendance and reward states clearly preview-only; no prizes or perks issued
- [x] Test reward thresholds and verify profile interactions on mobile/desktop; not published

Joined circles and team profiles:
- [x] Make every joined/followed circle open its feed, events, chat and member experience
- [x] Unify circle join/follow language and state without merging team follows with community memberships
- [x] Ensure team community links expose every associated circle
- [x] Elevate all team profiles with premium glass surfaces, hover effects and team-tailored imagery
- [x] Verify Pelicans circle entry, join, chat, events and Profile visibility on mobile/desktop; no backend changes

Current FanCircle presentation update:
- [x] Event-first feed and Discover with city selection and event search using canonical previews
- [x] Cinematic event rails, Instagram-style profile grid and consistent glass navigation/controls
- [x] Desktop/mobile interaction checks and focused event-filter tests
- [x] Communities rounded-glass reference, immediately visible college teams, verified Baylor profile and expandable team results; mobile/desktop checks and 15 focused tests passed
- [x] Premium bubble-glass event tiles, shared hover/sheen treatment and smooth page transitions; 68 tests plus desktop/mobile browser checks passed
- [x] Compact reference-style pill search with working Discover filter link, refined shortcut tiles and consistent glass controls; desktop/mobile checks and 68 tests passed
- [x] Reuse all six preserved Players Circle sponsor cards across FanCircle with source 16:10 artwork, 86% swipe rails, matching public-event sizing and intact membership gates; desktop/mobile checks and 68 tests passed
- [x] Match the Cowboys watch-party detail reference with cinematic hero, Cowboys logo, glass capacity/status/action panels, working preview controls and approval-gated RSVP; desktop/mobile checks and 68 tests passed
- [x] Rebuild Host as a cinematic glass four-step Game → Venue → Review → Publish flow with validated controls, smooth centered scrolling and approval-gated publishing; full browser flow and 69 tests passed

Official logo intro (updated to supplied six-stage storyboards):
- [x] Reusable frontend intro for both official logos: C-only fast orbit, late pointed extension, exact final artwork
- [x] Skip, replay and reduced-motion behavior; desktop/mobile preview checks

- [x] Game Tickets: featured Miami vs Texas Tech card on Home, Game Tickets page, seat map, view from seat, checkout, simulated confirmation, Go With My Circle; playoff logo added
- [ ] Game Tickets: tracked SeatGeek links (waits on the SeatGeek partner ID); real seat inventory, native payment and FEVO group checkout (wait on provider accounts)

Game Tickets reference refinement:
- [x] Match the ticket landing reference with the Miami–Texas Tech card, sport tiles, sample venue ideas and live upcoming games; desktop/phone sport filters and ticket navigation passed, 189 tests passed; not published

Restaurant directory nearby update (December 18):
- [x] Remove Top 10/rank presentation; radius-filter nearby restaurants and deals in the directory and Discover embed, nearest first.
- [x] Verify radius rules and preview controls for the directory and Discover; nearest-first, radius boundary and missing-location tests passed.
- [x] Owner confirmed the default radius is 10 miles.

Phone app (iPhone and Android), started December 18:
- [x] First version: Home with live scores, Discover, Circles, Players Circle (members-only), Profile, event and team pages, Game Tickets via SeatGeek; checked in Quick view only
- [x] Restyled the five tabs to match the website (top bar, fonts, glass cards, looping carousel); compared side by side in Quick view
- [ ] Match the event, team and ticket pages to the website
- [ ] Bring over Where to Watch with deals, quick booking, the video feed, seat maps and the intro video
- [ ] Sign-in and real data (waits on the company backend connection); store publishing (waits on Apple and Google developer accounts)
