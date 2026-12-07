# FanCircle frontend redesign

## Implemented
- FanCircle is now the first screen, with the supplied FanCircle mark and matching favicon, black header, white social surfaces, red actions, and Feed / Discover / Circles / Profile navigation. Desktop uses a wider social layout; phones use bottom navigation.
- Feed: For You / Following, sample fan handles, independent follow state, text/photo composer, likes, session-only comments, sharing, and loading/empty/error presentations.
- Profiles: cover/avatar, biography, city, favorite teams, follower/following placeholders, edit preview, joined circles, post composer and sharing.
- Circles: sample discovery, independent join state, Posts / Events / Members, public watch-party preview, invitations, and explicit pending organizer/moderator/member information.
- Discover separates public FanCircle events from Player Circle promotional previews. No premium content is injected into the public feed.
- Player Circle: premium entry, Coming Soon enrollment, four typed membership presentation states, member-status/settings preview, all six original sponsorship cards linking to the same preserved canonical event destinations, and an entry to the preserved original athlete experience. Approved premium components, ticket interfaces, sponsor assets and original event IDs were not edited.
- Watch parties: organizer game/venue/room request preview, terms review, pending approval, manager confirmation/counteroffer/decline/cancellation preview, organizer publication, and separate RSVP/waitlist/cancellation presentation. All use one sample event ID. No restaurant was contacted or booked.

## Explicit limitations and safety
- All social profiles, circles and activity are labeled isolated design fixtures. No follower/member totals, attendance counts, available seats or bookings are invented as real data.
- Social edits are memory-only previews; they do not survive refresh. A profile handle is editable, but uniqueness cannot be verified before backend integration.
- Membership selection changes presentation only, never authorization. Every state has unverified entitlement. No billing, enrollment, renewal, real member content access or payment collection is active.
- Restaurant approval is an explicitly public design-review screen containing sample data only, not a live manager dashboard. Editing proposed restaurant terms requires a new version and organizer reacceptance before confirmation. Room confirmation never creates a fan RSVP.
- Watch-party RSVP/waitlist buttons demonstrate separate states only; live availability, queue placement, eligibility and capacity are not simulated. Ordinary fan attendance does not depend on premium membership.
- Native sharing is attempted when supported; clipboard is the fallback. Invitation links open the canonical design destination, not a duplicated record. No address-book import or external auto-publishing was added.
- Existing backend configuration, authentication providers, staging migration package, schema, audit evidence and internal applications remain unchanged. Nothing was published or deployed.

## Remaining company-backend requirements
1. Complete separately approved staging reconstruction/verification before consumer integration.
2. Connect verified identity/session and public profile contracts; validate unique handles, profile ownership, media uploads and privacy controls.
3. Persist posts, comments, likes, follows and community memberships as independent records with authorized writes and moderation.
4. Return approved public event data separately from premium promotional previews. Verify active premium entitlements server-side for every restricted read/write; never trust a client selector, badge or storage value.
5. Reconnect canonical athlete events, approved availability, secure RSVP/waitlist/cancellation, ticket issuance, QR validation and authorized member perks through preserved interfaces.
6. Provide real games, venues, room capacities, game-time availability and manager-scoped access; versioned accepted terms and audited room allocations; organizer publication and cancellation notifications.
7. Enforce watch-party atomic/idempotent capacity claims and deterministic waitlist promotion on the shared RSVP system. Current preview counts cannot serve this purpose.
8. Approve prices, final benefits, participating athletes, enrollment/billing and watch-party pilot eligibility separately before activation.

## Verification
26 targeted rule/routing/migration-safeguard tests passed, including independence of fan follows and circle joins from membership and bookings. Browser checks exercised session-only follow/post/photo upload/join/profile edit, all four membership presentations, copied canonical invitation links, organizer request → manager confirmation → organizer publication → RSVP presentation, and original sponsorship-card navigation. Phone, desktop and the supplied 841×711 viewport showed no horizontal overflow or browser page errors, and checked images loaded. No authenticated live flow is claimed: the backend is deliberately disconnected.