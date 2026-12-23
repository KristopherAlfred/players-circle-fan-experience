// A game trip: what to book, in what order, and where each booking is made. FanCircle has no booking partner yet, so every step opens
// the provider's own page and the fan marks it booked afterwards. Saved trips live in this browser only.
import { useSyncExternalStore } from "react";
import { cityOf } from "../discoverHome";
import { gameDay } from "../reservations";
import { seatGeekUrl } from "../tickets";
import type { GameFacts } from "./insight";

export const STEPS = ["tickets", "travel", "stay", "food"] as const;
export type TripStep = typeof STEPS[number];
export type Trip = { id: string; title: string; home: string; away: string; date: string; day: string; venue: string; city: string; from: string; nights: number; people: number; checkIn: string; checkOut: string; done: TripStep[] };

const shift = (day: string, by: number) => new Date(Date.parse(`${day}T12:00:00Z`) + by * 86400_000).toISOString().slice(0, 10);
const same = (a: string, b: string) => cityOf(a).trim().toLowerCase() === cityOf(b).trim().toLowerCase();
/** One night means the night of the game; every extra night is added before it. */
export function planTrip(id: string, g: GameFacts, o: { from: string; nights: number | null; people: number | null }): Trip | null {
  const day = gameDay(g.date); if (!day || !g.date || !g.city) return null;
  const nights = o.nights ?? (same(o.from, g.city) ? 0 : 1);
  return { id, title: g.title, home: g.home, away: g.away, date: g.date, day, venue: g.venue ?? "", city: g.city, from: o.from, nights, people: o.people ?? 2, checkIn: shift(day, 1 - Math.max(1, nights)), checkOut: shift(day, nights ? 1 : 0), done: [] };
}
export const isAway = (t: Trip) => !same(t.from, t.city);
export const stepsOf = (t: Trip): TripStep[] => STEPS.filter(s => s !== "stay" || t.nights > 0);
/** Where each step is booked. Only the trip's own city, dates and teams go into a link, never anything about the fan. */
export function bookingUrl(t: Trip, step: TripStep): { site: string; url: string } {
  const q = encodeURIComponent, spot = [t.venue, t.city].filter(Boolean).join(", ");
  switch (step) {
    case "tickets": return { site: "SeatGeek", url: seatGeekUrl(t.home, t.away) };
    case "travel": return isAway(t) ? { site: "Google Flights", url: `https://www.google.com/travel/flights?q=${q(`Flights from ${t.from} to ${t.city} on ${t.checkIn} returning ${t.checkOut}`)}` } : { site: "Google Maps", url: `https://www.google.com/maps/dir/?api=1&destination=${q(spot)}` };
    case "stay": return { site: "Google Hotels", url: `https://www.google.com/travel/search?q=${q(`hotels near ${spot} ${t.checkIn} to ${t.checkOut}`)}` };
    case "food": return { site: "Google Maps", url: `https://www.google.com/maps/search/?api=1&query=${q(`restaurants near ${spot}`)}` };
  }
}

const KEY = "fancircle-trips-v1"; let trips: Trip[] = []; const NONE: Trip[] = [], listeners = new Set<() => void>();
export function readTrips(raw: string | null, today = ""): Trip[] {
  try { const v: unknown = JSON.parse(raw ?? "[]"); return (Array.isArray(v) ? v as Trip[] : []).filter(t => t && typeof t.id === "string" && typeof t.title === "string" && /^\d{4}-\d\d-\d\d$/.test(t.day) && t.day >= today && Array.isArray(t.done) && typeof t.city === "string" && typeof t.from === "string").slice(-12); } catch { return []; }
}
function keep(next: Trip[]) { trips = next; listeners.forEach(fn => fn()); try { localStorage.setItem(KEY, JSON.stringify(trips)); } catch { /* This visit only. */ } }
export function restoreTrips() { try { trips = readTrips(localStorage.getItem(KEY), new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" })); listeners.forEach(fn => fn()); } catch { /* None. */ } }
export const savedTrips = () => trips;
export const useTrips = () => useSyncExternalStore(fn => { listeners.add(fn); return () => { listeners.delete(fn); }; }, () => trips, () => NONE);
export const saveTrip = (t: Trip) => keep([...trips.filter(x => x.id !== t.id), t].sort((a, b) => a.date.localeCompare(b.date)));
export const dropTrip = (id: string) => keep(trips.filter(t => t.id !== id));
export const markBooked = (id: string, step: TripStep) => keep(trips.map(t => t.id !== id ? t : { ...t, done: t.done.includes(step) ? t.done.filter(s => s !== step) : [...t.done, step] }));
