// Remembers an RSVP a fan started before Google sign-in sent them away, so the
// fan app can reopen that event and finish the reservation when they return.
const KEY = "pending-event-rsvp";
const MAX_AGE = 15 * 60_000;
export type PendingRsvp = { eventId: string; tier: string; at: number };

export function savePendingRsvp(eventId: string, tier: string) {
  try { sessionStorage.setItem(KEY, JSON.stringify({ eventId, tier, at: Date.now() })); } catch { /* storage blocked */ }
}
export function readPendingRsvp(): PendingRsvp | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as PendingRsvp;
    if (!p?.eventId || Date.now() - p.at > MAX_AGE) { sessionStorage.removeItem(KEY); return null; }
    return p;
  } catch { return null; }
}
export function clearPendingRsvp() { try { sessionStorage.removeItem(KEY); } catch { /* ignore */ } }
