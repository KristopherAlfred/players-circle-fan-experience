<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Players Circle fan app (extracted from "Homecoming Gathering Guide")
- This app is the consumer frontend only; internal dashboards, Admin, Athlete Creator and Brand Studio remain separate apps sharing the company backend. Why: prevent consumer/internal workflow coupling while preserving the four-app split.
- Never create a database, Lovable Cloud project or copied records here; data comes only from the company-owned backend via the controlled migration. Why: single source of truth across all four apps.
- `src/integrations/supabase/client.ts` is a deliberate disconnected stub returning BACKEND_PENDING; replace it only when the company backend contract is connected, and flip `BACKEND_CONNECTED` in `src/lib/backend/connection.ts`. Why: makes every unconnected path visibly pending instead of faking data.
- Preserved source components (experience, circleEvents, templates) must not be redesigned; tsconfig keeps the source's looser strictness flags so they compile unchanged. Why: design preservation requirement (§11).
- Reuse the preserved PlayersTV experience and canonical event destination within the broader consumer shell; unrelated athlete templates remain unrouted. Why: expand navigation without duplicating or redesigning approved event experiences.
- Keep social and restaurant schema proposals separate from the source-parity baseline and verifier until separately approved. Why: additive feature work must not invalidate reconstruction evidence or silently authorize a restore.
- Keep historical SQL under docs/migration/audit-only and test restoration tooling with disposable local fixtures; never include audit paths in migration runners. Why: preserve evidence without replaying seeds, schedules or superseded permissions against company databases.
- The production target is PlayersTV-owned external Supabase, with GitHub holding source and migration history and Vercel hosting the applications; use Cursor for backend migration and security work. Why: company architecture requires externally managed infrastructure without changing the fan frontend.
- FanCircle routes use a scoped social shell and in-memory preview context; preserved event/athlete routes stay outside that shell. Why: additive navigation must not alter approved premium components or imply durable social writes.
- Membership presentation selectors never grant authorization; restrict real access to backend-verified entitlements. Why: disconnected design states must not become client-side paywall bypasses.
- Both consumer brands expose landing screens; Player Circle’s disconnected preview CTA enters its preserved home without auth, while live entry retains normal onboarding. Why: restore original entry design without granting live entitlement.
- Use the source app’s exact 372×760px screen and 10px bezel for both desktop iPhone frames without viewport-height shrinking; use container-scoped FanCircle phone layout with internal scrolling and bottom navigation, and leave mobile full-screen. Why: match the original device dimensions; shorter desktop viewports scroll instead of shrinking the phone.
- Keep watch-party booking transitions in a typed frontend contract with a single canonical preview event ID and versioned accepted terms. Why: organizer/restaurant previews can test the approval sequence without issuing real bookings or RSVP records.

- Keep FanCircle landing at / and its social feed at /feed; theme only the scoped FanCircle shell and leave preserved athlete/event styles independent. Why: matching brand entry must not redesign the approved premium experience.

- FanCircle discovery references canonical preview event IDs through a shared browser-safe presentation selector; city filters never relabel national previews as local. Why: event-first layouts must preserve destinations and disconnected-data honesty.

- Player Circle's logo intro crops the existing official artwork into motion layers and resolves to the untouched image on its four-second timeline. Why: preserving the premium experience requires exact artwork rather than rebuilt typography or symbols.
- FanCircleShell defers VideoIntroSplash on the landing route until entry to the feed, using session-only playback tracking and bounded loading/stall fallbacks; render its absolute, contain-fitted splash inside the phone screen, including at /brand-intro-preview. Why: Enter FanCircle must play the uncropped supplied intro within the same device without consuming the session before the click or replaying on tab navigation.
- Reset the intro session guard on each explicit landing Enter click and re-arm the shell on landing return; keep normal tab navigation guarded. Why: back-and-enter must replay without replaying on unrelated navigation.
- An explicit Enter FanCircle tap always plays the intro, even with Reduce Motion on (owner request); only automatic openings honour reduced motion. Attempt original intro audio playback with no skip or volume controls; fall back to muted playback only on browser rejection. Why: preserve the requested uninterrupted presentation without letting autoplay restrictions block entry.
- The FanCircle intro uses one shared video element (`src/lib/fancircle/introVideoPlayer.ts`) started synchronously in the Enter FanCircle tap; its module-level entry flag keeps the splash on screen from the tap until the video ends, across route remounts. Why: phones only allow sound from a gesture, and session flags alone hid the splash while audio played.
- The global backend-pending banner is not rendered (owner request); pending status stays visible on individual unconnected screens.
- Every exclusive Players Circle event tap goes through `ExclusiveEventLink`/`exclusiveEventAccess`: unlock screen for non-members, real `/e/$id` for members; once connected only a backend-verified entitlement opens it. Why: FanCircle is the one app and Players Circle is a membership inside it, without client-side paywall bypass.
- FanCircle bottom nav has five tabs: Feed, Discover, Circles, Players Circle, Profile. Players Circle groups and team groups (source fixtures) are listed free on Circles without fake member counts. Why: owner request; Players Circle lives inside FanCircle.
- FanCircle Home and Discover use scoped reference presentation cards pointing at canonical events through ExclusiveEventLink; preserve source CommunityHub and RSVP/ticket components independently. Why: unified public/premium discovery must match the approved six-screen reference without changing source experiences or bypassing membership.
- Keep illustrative watch-party capacity separate from booking state and clearly marked in the UI. Why: reference counts must never become actual venue commitments or attendance records.
- New communities remain in the scoped preview context; reset the phone's internal scroll only when the pathname changes, not when search-state tabs change; team tab navigation uses resetScroll: false. Why: new screens open at the top while profile tabs preserve the fan's place.

- Team profiles use a verified static identity/asset catalog plus `teamMedia.ts` for illustrative team-tailored photos, one display-only sample watch party and sample fan posts per team (owner request); keep these labelled samples, never official posts, follower totals or bookable events. Following a team joins its canonical main Fan Circle; other community joins remain independent. Why: rich team pages without fabricating real data, with one shared follow/join preview state.
- Team directory filters and profile tabs live in validated URL search state; use the shared event-card component for both team pages and discovery. Why: shareable team views and identical premium access gates without circular component imports.
- Event-pass and Apple Wallet presentation remains a shared frontend preview; never download an unsigned .pkpass or simulate Wallet installation. Why: real Wallet passes require verified company registrations and server-side Apple certificate signing.

- The landing background player is a muted, looping, decorative sibling of the phone app, independent from the cinematic Enter intro; pause for hidden tabs/reduced motion and retain a poster fallback. Why: full-screen motion stays behind scrolling glass content without interfering with gesture-started intro playback.
- FanCircleShell shows a header back button on every non-tab path in place of the profile avatar; it uses `backStack` to return to the previous page in one step (skipping same-page tab entries), falls back to a client-side /feed navigation when opened directly, and the shell restores each page's own scroll position on return. Why: one shared back control that never reloads the app, needs one tap, and keeps the fan's place.
- Feed videos render through `FeedVideo`, whose shared in-view manager plays only the most centered on-screen video; never add autoPlay or native controls to a feed video. Why: one Instagram-style scroll-to-play behaviour with a single playing video and no scroll jumps.
- Feed post likes, saves and comments live in the session-only `postEngagement` store and show only this fan's own reactions, never totals; a feed video tap opens the in-phone reel viewer portaled into `.fc-app`. Why: reactions stay honest until the backend is connected and the viewer stays inside the phone frame.
- League highlight posts load the scores feed by season week (`dates=<year>&seasontype&week`), never by a date range, rank games with `gameBuzz` and choose one clip with `pickStandout`. Why: the feed rejects date ranges with a 400, which silently emptied the feed.
- Any clear tap layer over media must out-rank the global `.fc-app button` glass rule (use a `parent > button.class` selector) and reset `backdrop-filter` and `background-image`. Why: the global button glass otherwise blurs the picture underneath.
- The Home feed passes `fresh` to `useHighlightPosts` and shuffles sample posts with a seed drawn in a browser effect; other feeds keep their fixed order. Why: every visit shows a new mix without a server/browser mismatch.
- Schedule win chances come only from the scores feed projection via `teamWinChance`; a game without one shows no chance. Why: never invent a probability.
- Tab and filter changes never push history entries (`replace: true`, `resetScroll: false` for URL tabs), and FanCircleShell's `holdPlace` click-capture keeps `.fc-main` tall enough that a tapped tab row stays put when its section shrinks. Why: one shared fix for jolts on every tab row instead of per-page min-heights.
