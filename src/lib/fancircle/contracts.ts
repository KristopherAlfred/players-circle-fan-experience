export type MembershipState = "visitor" | "free" | "premium" | "inactive";
export const MEMBERSHIP_LABELS: Record<MembershipState, string> = {
  visitor: "Not signed in", free: "Free FanCircle member", premium: "Player Circle member", inactive: "Inactive membership",
};
export const MEMBERSHIP_PRICE = "Coming Soon";
/** Only the disconnected design preview skips onboarding; live entry stays unchanged. */
export function playerCircleEntryPage(previewRequested: boolean, backendConnected: boolean, showLanding = false): "home" | "landing" {
  if (showLanding) return "landing";
  return previewRequested && !backendConnected ? "home" : "landing";
}
/** Presentation is not authorization. A verified entitlement must come from the backend. */
export function canAccessPremium(state: MembershipState, entitlement: { verified: boolean; active: boolean } | null) {
  return state === "premium" && entitlement?.verified === true && entitlement.active === true;
}
export type BookingStatus = "draft" | "pending_venue" | "changes_proposed" | "venue_confirmed" | "published" | "cancelled" | "declined";
export interface PreviewBooking {
  eventId: string; status: BookingStatus; venueConfirmed: boolean; termsVersion: number; acceptedVersion: number;
  game: string; venue: string; room: string; seats: number; sound: string; minimum: string; deposit: string;
}
export function acceptsRsvp(booking: PreviewBooking) {
  return booking.status === "published" && booking.venueConfirmed && booking.termsVersion === booking.acceptedVersion;
}
export function bookingTransition(booking: PreviewBooking, action: "request" | "confirm" | "publish" | "cancel" | "counteroffer" | "decline"): PreviewBooking {
  if (action === "cancel") return { ...booking, status: "cancelled", venueConfirmed: false };
  if (action === "request" && (booking.status === "draft" || booking.status === "changes_proposed")) return { ...booking, status: "pending_venue", acceptedVersion: booking.termsVersion };
  if (action === "counteroffer" && booking.status === "pending_venue") return { ...booking, status: "changes_proposed", termsVersion: booking.termsVersion + 1, venueConfirmed: false };
  if (action === "decline" && booking.status === "pending_venue") return { ...booking, status: "declined", venueConfirmed: false };
  if (action === "confirm" && booking.status === "pending_venue" && booking.acceptedVersion === booking.termsVersion) return { ...booking, status: "venue_confirmed", venueConfirmed: true };
  if (action === "publish" && booking.status === "venue_confirmed" && booking.venueConfirmed) return { ...booking, status: "published" };
  return booking;
}/**
 * Where an exclusive Players Circle event tap goes. Once the backend is connected, only a
 * backend-verified active entitlement opens the event. While disconnected, the "premium"
 * presentation state previews the member path; it grants nothing real.
 */
export function exclusiveEventAccess(state: MembershipState, entitlement: { verified: boolean; active: boolean } | null, backendConnected: boolean): "event" | "unlock" {
  if (backendConnected) return canAccessPremium(state, entitlement) ? "event" : "unlock";
  return state === "premium" ? "event" : "unlock";
}
