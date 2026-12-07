import { describe, expect, it } from "vitest";
import { acceptsRsvp, bookingTransition, canAccessPremium, MEMBERSHIP_PRICE, playerCircleEntryPage } from "@/lib/fancircle/contracts";
import { PREVIEW_BOOKING } from "@/lib/fancircle/previewFixtures";

describe("Premium access preparation", () => {
  it("restores the original landing before disconnected preview entry", () => expect(playerCircleEntryPage(true, false, true)).toBe("landing"));
  it("enters the disconnected Player Circle preview automatically", () => expect(playerCircleEntryPage(true, false)).toBe("home"));
  it("never skips live onboarding using a preview flag", () => expect(playerCircleEntryPage(true, true)).toBe("landing"));
  it("preserves normal experience entry", () => expect(playerCircleEntryPage(false, false)).toBe("landing"));
  it("keeps unapproved pricing Coming Soon", () => expect(MEMBERSHIP_PRICE).toBe("Coming Soon"));
  it("does not authorize a visual premium state without backend verification", () => expect(canAccessPremium("premium", null)).toBe(false));
  it("rejects unverified active entitlements", () => expect(canAccessPremium("premium", { verified: false, active: true })).toBe(false));
  it("keeps free fans outside restricted premium access", () => expect(canAccessPremium("free", { verified: true, active: true })).toBe(false));
  it("keeps visitors outside restricted premium access", () => expect(canAccessPremium("visitor", { verified: true, active: true })).toBe(false));
  it("keeps inactive members outside restricted premium access", () => expect(canAccessPremium("inactive", { verified: true, active: true })).toBe(false));
  it("requires an active verified entitlement for premium access", () => { expect(canAccessPremium("premium", { verified: true, active: false })).toBe(false); expect(canAccessPremium("premium", { verified: true, active: true })).toBe(true); });
});
describe("Frontend watch-party sequencing", () => {
  it("keeps RSVP closed while manager approval is pending", () => expect(acceptsRsvp(bookingTransition(PREVIEW_BOOKING, "request"))).toBe(false));
  it("cannot publish an unconfirmed request", () => expect(bookingTransition(PREVIEW_BOOKING, "publish").status).toBe("draft"));
  it("keeps confirmed but unpublished RSVP closed", () => { const b = bookingTransition(bookingTransition(PREVIEW_BOOKING, "request"), "confirm"); expect(b.status).toBe("venue_confirmed"); expect(acceptsRsvp(b)).toBe(false); });
  it("opens the RSVP presentation only after confirmation and publication", () => { const b = bookingTransition(bookingTransition(bookingTransition(PREVIEW_BOOKING, "request"), "confirm"), "publish"); expect(acceptsRsvp(b)).toBe(true); });
  it("requires acceptance of a new terms version before confirmation", () => { const b = bookingTransition(bookingTransition(PREVIEW_BOOKING, "request"), "counteroffer"); expect(b.termsVersion).toBe(2); expect(b.acceptedVersion).toBe(1); expect(bookingTransition(b, "confirm").venueConfirmed).toBe(false); expect(bookingTransition(bookingTransition(b, "request"), "confirm").venueConfirmed).toBe(true); });
  it("closes RSVP after venue cancellation", () => { const b = bookingTransition(bookingTransition(bookingTransition(PREVIEW_BOOKING, "request"), "confirm"), "publish"); expect(acceptsRsvp(bookingTransition(b, "cancel"))).toBe(false); });
  it("retains one event ID throughout request, confirmation, publication and cancellation", () => { let b = PREVIEW_BOOKING; for (const action of ["request", "confirm", "publish", "cancel"] as const) { b = bookingTransition(b, action); expect(b.eventId).toBe("preview-cowboys-watch-party"); } });
  it("does not create attendance by confirming a room", () => { const b = bookingTransition(bookingTransition(PREVIEW_BOOKING, "request"), "confirm"); expect(b).not.toHaveProperty("rsvp"); expect(b).not.toHaveProperty("members"); });
});
import { exclusiveEventAccess } from "@/lib/fancircle/contracts";
describe("exclusive Players Circle events", () => {
  it("free members get the unlock screen", () => { expect(exclusiveEventAccess("free", null, false)).toBe("unlock"); });
  it("members open the event in preview", () => { expect(exclusiveEventAccess("premium", null, false)).toBe("event"); });
  it("once connected, only a verified active entitlement opens the event", () => {
    expect(exclusiveEventAccess("premium", null, true)).toBe("unlock");
    expect(exclusiveEventAccess("premium", { verified: true, active: true }, true)).toBe("event");
  });
});
