import type { BookMode } from "./quickBook";

/** A booking the fan confirmed in the tap-through flow. Session-only preview: no venue was contacted and nothing is held. */
export type Reservation = { id: string; mode: BookMode; venue: string; mapsUrl: string | null; game: string | null; guests: number; date: string | null; time: string | null; eventId: string | null };

/** The calendar day (Eastern time, like every game time in the app) a game is played on. */
export function gameDay(iso: string | undefined): string | null {
  const at = iso ? new Date(iso) : null;
  if (!at || !Number.isFinite(at.getTime())) return null;
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(at);
}
/** Soonest first; bookings still waiting for a date go last. */
export function sortReservations(list: Reservation[]): Reservation[] {
  return [...list].sort((a, b) => a.date === b.date ? 0 : a.date === null ? 1 : b.date === null ? -1 : a.date < b.date ? -1 : 1);
}
/** Adds a booking. A fan hosts one preview watch party at a time, so a new one replaces the last; tables add up. */
export function saveReservation(list: Reservation[], next: Reservation): Reservation[] {
  return sortReservations([...list.filter(r => r.id !== next.id && !(next.mode === "party" && r.mode === "party")), next]);
}
export const removeReservation = (list: Reservation[], id: string) => list.filter(r => r.id !== id);
export const reservationsOn = (list: Reservation[], date: string) => list.filter(r => r.date === date);
export const reservationDates = (list: Reservation[]) => [...new Set(list.flatMap(r => r.date ? [r.date] : []))].sort();
/** The booking shown first on Home and the profile. */
export const nextReservation = (list: Reservation[]): Reservation | undefined => sortReservations(list)[0];

const part = (date: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));
export const reservationDay = (date: string) => ({ weekday: part(date, { weekday: "short" }), day: part(date, { day: "numeric" }), month: part(date, { month: "short" }) });
export function reservationWhen(r: Reservation): string {
  if (!r.date) return r.time ? `${r.time} · date set when you pick the game` : "Date set when you pick the game";
  const d = reservationDay(r.date);
  return [`${d.weekday}, ${d.month} ${d.day}`, r.time].filter(Boolean).join(" · ");
}
