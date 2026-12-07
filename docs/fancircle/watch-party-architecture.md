# FanCircle watch-party architecture

Status: **proposed feature-flagged workstream within FanCircle; no implementation or production migration yet**. Leadership now places Player Circle experiences within FanCircle. Restaurant capabilities remain separate from source-parity reconstruction; expanded release scope and the earlier February 1, 2027 target require review in the [leadership readiness assessment](leadership-readiness-review.md).

Sources reviewed: Deron's `FanCircle_Watch_Party_Engineering_Brief.pdf`, `Fan_Circle_by_PlayersTV.pdf`, the supplied FanCircle/Players Circle logo-concept image, and Players Circle Architecture v3. The supplied venues, times, prices, memberships, and counts are illustrative, not live records.

## 1. Product boundary

A fan organizer requests restaurant space for a specific game. The restaurant commits a room and allocation. Only after venue confirmation and organizer publication can individual fans claim places within that allocation.

FanCircle is the foundational consumer platform; Discover includes FanCircle and Player Circle athlete-led experiences. **Share to My Circle** must share the original event ID, organizer, and registration path—not clone the listing. A community-hosted watch party names the fan community as host and the restaurant as venue.

The pilot uses direct restaurant-manager approval. OpenTable is only a possible later booking channel; no provider integration or instant confirmation is assumed.

## 2. Non-negotiable rules

1. A room booking and a fan RSVP are different records with different owners and lifecycles.
2. One watch-party event ID serves the circle invitation, shared link, and any Discover listing.
3. Pending requests and counteroffers keep RSVPs closed.
4. RSVPs open only when the venue has confirmed final terms and the organizer has published the event.
5. Confirmed fan attendance can never exceed the confirmed booking allocation.
6. A fan counts at most once per event; repeated RSVP submission is idempotent.
7. Concurrent claims for the final place commit exactly one RSVP and offer the other fan the waitlist.
8. A venue counteroffer creates a new immutable terms version; the organizer must accept/resubmit it before manager confirmation.
9. A changed time requires a new check that the venue can show the selected game.
10. Repeated manager confirmation cannot allocate the same room twice.
11. The system prevents overlapping confirmed commitments for the same room and time.
12. A fan cancellation releases one place. A venue cancellation closes RSVPs and notifies the organizer and affected attendees.
13. Rebooking another game creates a new request and allocation; it does not rewrite the historical booking.
14. All views and dashboards derive seat counts from authoritative backend records, never client-maintained counters or mockup values.
15. Circle members can RSVP without buying the proposed Host upgrade. Only eligible organizers receive booking tools.
16. Staff approval requirements for athlete events remain intact; watch-party permissions must not bypass existing event governance.

## 3. Extension of the existing events system

Use the existing canonical event, RSVP, waitlist, and role/permission records as the core. Add watch-party-specific relations in a later reviewed migration; do not create a parallel event or attendance system.

Final physical names and foreign keys must be reconciled with the migrated source schema before implementation. The logical model is:

| Logical record | Purpose and important fields |
| --- | --- |
| Venue | Restaurant identity, location, contact/approval routing, game capabilities, active status |
| Venue room | Venue, room name, maximum physical capacity, availability constraints, active status |
| Venue manager access | Server-verified manager identity scoped to a venue; no client-side role flag |
| Watch-party booking request | Circle, organizer, game identity, venue/room, local kickoff and time zone, current version, status, linked event ID |
| Booking terms version | Immutable version number, requested seats, sound arrangement, group minimum, deposit, proposed time/room/game details, terms text/version, accepted-by/time, proposer, status |
| Confirmed venue booking | Request/version, manager confirmation identity/time, final allocation, confirmed room/time, cancellation details, idempotency key |
| Event extension | One-to-one link from the existing event to its booking request; community host, restaurant venue, booking-derived allocation |
| Existing fan RSVP | One confirmed attendee place within the event's allocation; existing ownership and history retained |
| Existing waitlist entry | Ordered eligible fan interest after allocation is full; existing deterministic promotion rules retained |
| Booking audit/notification | Request/version/confirmation/cancellation history and organizer/manager/fan notification status |

### Capacity definitions

- `room_capacity`: physical maximum for the venue room (50 in the brief's example).
- `requested_seats`: allocation sought by the organizer (45 in the example).
- `confirmed_allocation`: allocation committed by the manager on accepted terms.
- `confirmed_attendees`: count of active, confirmed individual fan RSVPs for the one event ID.
- `available_seats = greatest(confirmed_allocation - confirmed_attendees, 0)`.

Before confirmation or publication, available seats are not offered. With 32 confirmed attendees and a 45-seat confirmed allocation, circle, Discover, event details, and authorized dashboards all show **13 available**. The circle's 48-member count is community metadata and never enters seat arithmetic.

## 4. State model

### Booking request

```text
draft
  -> pending_venue
  -> changes_proposed -> pending_organizer_acceptance -> pending_venue
  -> venue_confirmed
  -> published
  -> completed

pending_venue / changes_proposed / venue_confirmed / published
  -> cancelled_by_organizer

pending_venue / changes_proposed / venue_confirmed / published
  -> cancelled_by_venue

pending_venue / changes_proposed
  -> declined_by_venue
```

Only `published` with a current `venue_confirmed` booking accepts new RSVPs. Cancellation, decline, completion, or a superseded terms version closes new RSVPs. Terminal records remain auditable.

### Terms versioning

- The organizer's initial request creates version 1, including accepted terms version and acceptance timestamp.
- A manager counteroffer creates version N+1 rather than mutating version N.
- The organizer accepts the complete new version and resubmits; acceptance of an old version is rejected.
- Manager confirmation references exactly one current accepted version.
- Any material change after confirmation requires the approved cancellation/rebooking flow rather than silently changing capacity or time beneath existing RSVPs.

## 5. Transaction and concurrency design

### Manager confirmation

In one server-authorized transaction:

1. Lock the request and verify the manager's venue scope.
2. Verify the current terms version is organizer-accepted and still pending venue confirmation.
3. Lock/check room availability for the confirmed interval and reject overlapping commitments.
4. Insert the confirmed booking once using a unique request/version constraint and an idempotency key.
5. Set the final allocation and update booking status.
6. Write audit history; queue notifications after commit.

A repeated request returns the existing confirmation without allocating more seats.

### Publish

In one transaction, verify organizer permission, current venue confirmation, valid event data, and required governance; then attach the single booking/event relation and publish. Publishing does not create another event or copy seat counts.

### Fan RSVP

Use the existing atomic RSVP path, extended to enforce watch-party allocation:

1. Verify event is published, booking is venue-confirmed, and the fan is eligible.
2. Lock the capacity row or use an equivalent serialized capacity constraint.
3. Return the existing active RSVP if the fan already holds one.
4. Count active confirmed RSVPs under the same lock.
5. If below confirmed allocation, insert one confirmed RSVP; otherwise create/return one ordered waitlist entry.
6. Commit before returning counts; all views reread authoritative state.

### Cancellation and promotion

- A fan cancellation changes that RSVP to cancelled/history and releases exactly one place.
- Use the existing owner-authorized transaction and deterministic eligible-waitlist ordering to promote exactly one fan when automatic promotion is the configured policy.
- Do not introduce a second watch-party-specific promotion algorithm. Architecture v3 already calls for deterministic cancellation/promotion behavior.
- A venue cancellation closes the event to new RSVPs, preserves booking/attendance history, and triggers organizer and attendee notifications. Whether confirmed attendees become cancelled or another explicit state must follow the existing event-cancellation policy.

## 6. Lightweight restaurant interface

Keep the pilot interface intentionally small and mobile-usable, separate from fan and PlayersTV admin dashboards:

1. **Secure manager sign-in/link:** manager identity is verified server-side and scoped to one or more venues.
2. **Request queue:** pending, changes proposed, confirmed, and cancelled requests; no unrelated fan data.
3. **Request detail:** community/host, selected game, local time/time zone, room, requested seats, sound, spend minimum, deposit, terms version, and organizer contact channel.
4. **Actions:** Confirm room, Suggest another time/room, Decline, and Cancel confirmed booking with reason/confirmation.
5. **Counteroffer:** edits create a new terms version and return it to the organizer; they never confirm directly.
6. **Confirmation review:** show final accepted terms and allocation before an idempotent commit.
7. **Booking list:** upcoming confirmed bookings and allocation; individual fan details are limited to what the venue operationally needs and approved by policy.

Restaurant managers do not receive PlayersTV staff roles, athlete approval powers, brand reporting, or unrestricted attendee/profile access.

## 7. Organizer and fan behavior

### Organizer

- Start from the circle so circle and game context are prefilled.
- Search/select venue and room; review capacity and game-day details.
- Request seats and accept a specific terms version.
- Track Pending, Changes proposed, Venue confirmed, Published, or Cancelled.
- Review and accept/resubmit a counteroffer.
- Publish only after confirmation; share the single event link.

### Fan

- See community host, restaurant venue, game/time, venue-confirmed status, and authoritative availability.
- RSVP when places remain; repeated submission leaves counts unchanged.
- Join the waitlist when full.
- Cancel through the existing RSVP flow and receive promotion/cancellation notifications as applicable.
- No Host upgrade is required for ordinary RSVP.

## 8. Authorization and privacy

- Enforce organizer, manager, fan, and staff permissions with server-verified roles/relationships and RLS.
- Grant anon access only to deliberately public published event fields; never expose requests, private terms, manager details, attendee lists, or booking notes publicly.
- Organizers manage only their circle's requests. Managers act only on their venue's requests. Fans mutate only their own RSVP/waitlist entries.
- Privileged confirmation/capacity/cancellation functions execute server-side with narrow grants and audit records.
- The feature flag disables writes and UI entry points but is not a security boundary; backend policies and function authorization remain enforced when the flag is off.
- Never expose restaurant booking terms or attendee information through a public API route without caller verification.

## 9. Notifications and audit

Use idempotent post-commit jobs for request submitted, counteroffer proposed, organizer resubmission, venue confirmed, published, RSVP/waitlist confirmation, promotion, organizer cancellation, and venue cancellation. Record notification status without treating queued/delivered notifications as booking truth.

Audit entries preserve actor, action, request/event ID, terms version, old/new status, allocation, timestamp, and correlation/idempotency key. Do not log secret values or unnecessary attendee personal data.

## 10. Feature-flag rollout

Proposed flag: `fancircle_watch_party` (final configuration location decided during backend implementation).

1. **Off everywhere:** schema may be reviewed but no public entry points, schedules, provider calls, or writes are enabled.
2. **Local/test only:** synthetic venues and test users, with no live restaurant commitments.
3. **Internal staging:** direct manager approval, capacity/concurrency tests, cancellation and notification tests.
4. **Limited pilot:** allowlisted circles and venues, manual operational monitoring.
5. **General availability:** separate approval after core migration and launch readiness; no instant provider confirmation until status ownership and webhook reconciliation are designed.

The flag must not fork event IDs, RSVP tables, seat arithmetic, or existing frontend design.

## 11. Acceptance tests

### Brief scenarios

- Pending request: RSVP closed.
- Counteroffer: old version cannot be accepted/confirmed; RSVP remains closed.
- Confirmed but unpublished: RSVP closed.
- Confirmed and published: eligible fans can RSVP.
- 32 confirmed of 45: every view reports 13 available.
- Repeat RSVP by one fan: confirmed count remains 32.
- Two fans race for seat 45: one confirmed, one waitlisted, never 46.
- Full at 45: later fans join the waitlist.
- Fan cancellation: exactly one place releases; configured deterministic promotion handles exactly one eligible entry.
- Venue cancellation: new RSVPs close and organizer/attendee notifications are queued.
- Rebooking another game: new request, terms, allocation, and event relationship as required; historical booking remains unchanged.
- Repeated manager confirmation: one booking and one allocation only.
- Overlapping room commitments: second conflicting confirmation rejected.
- Changed game time: venue game-availability recheck required.

### Authorization and integration

- Non-organizer cannot create/publish a circle booking.
- Non-Host circle member can still RSVP.
- Manager cannot confirm another venue's request or access unrelated attendee data.
- Fan cannot confirm a room, set allocation, approve terms, or promote themselves.
- Circle share and Discover resolve the same event ID and counts.
- Feature-flag-off requests are rejected server-side.
- Future reservation-provider webhooks cannot silently override direct-manager status without an explicit status-owner decision.

## 12. Decisions required before implementation

1. Host eligibility and any future annual/monthly membership terms. All leadership planning prices and percentages are provisional; no charge is launched or hardcoded.
2. The production cancellation policy for confirmed attendee records after venue cancellation.
3. Reservation-provider ownership/status reconciliation if a provider such as OpenTable is added later.
4. Final venue manager invitation/onboarding and operational support ownership.
5. Final physical table/column mapping after canonical source-schema reconciliation.

These decisions do not block the core backend migration. No FanCircle schema, UI, provider integration, or production data change is included in the current migration-preparation implementation.
