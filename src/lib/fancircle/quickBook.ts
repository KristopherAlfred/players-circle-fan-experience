import { bookingTransition, type PreviewBooking } from "./contracts";

/** Tap-through booking: every answer is a button, never a typed field. Nothing here contacts a venue. */
export type BookMode = "party" | "table";
export const readBookMode = (value: unknown): BookMode => value === "table" ? "table" : "party";
export const GUEST_CHOICES: Record<BookMode, number[]> = { table: [1, 2, 3, 4, 5, 6, 8, 10], party: [6, 8, 10, 12, 16, 20, 30, 40] };
export const ARRIVALS = [{ minutes: 60, label: "1 hour early" }, { minutes: 30, label: "30 min early" }, { minutes: 0, label: "At kickoff" }] as const;

const pad = (n: number) => String(n).padStart(2, "0");
export const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** The next days a fan can ask for, starting today. */
export function bookingDays(now: Date, count = 7): { key: string; top: string; sub: string }[] {
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    return { key: dayKey(d), top: i === 0 ? "Today" : i === 1 ? "Tomorrow" : d.toLocaleDateString("en-US", { weekday: "short" }), sub: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }) };
  });
}
/** Minutes after midnight for each time a fan can ask for. These are the fan's preferred times, not a venue's open tables. */
export const TABLE_SLOTS = [690, 720, 750, 780, 1020, 1050, 1080, 1110, 1140, 1170, 1200, 1230];
export const slotLabel = (m: number) => `${Math.floor(m / 60) % 12 || 12}:${pad(m % 60)} ${m < 720 ? "AM" : "PM"}`;
/** Today only offers times at least 30 minutes away; later days offer every time. */
export function tableTimes(day: string, now: Date): number[] {
  if (day !== dayKey(now)) return TABLE_SLOTS;
  const soonest = now.getHours() * 60 + now.getMinutes() + 30;
  return TABLE_SLOTS.filter(m => m >= soonest);
}
/** When the group arrives, counted back from the feed's kickoff time. */
export function arrivalTime(gameDate: string | undefined, minutesEarly: number): string | null {
  const start = gameDate ? new Date(gameDate).getTime() : NaN;
  if (!Number.isFinite(start)) return null;
  return `${new Date(start - minutesEarly * 60_000).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "America/New_York" })} ET`;
}
export type QuickChoice = { venue: string; game: string | null; guests: number; sound: boolean };
/** Walks the preview booking through request, venue confirmation and publication in one tap. Preview only: no venue is asked. */
export function confirmQuickBooking(booking: PreviewBooking, choice: QuickChoice): PreviewBooking {
  const draft: PreviewBooking = { ...booking, status: "draft", venueConfirmed: false, venue: choice.venue, game: choice.game ?? booking.game, seats: choice.guests, sound: choice.sound ? "Game sound requested" : "No game sound" };
  return (["request", "confirm", "publish"] as const).reduce((b, action) => bookingTransition(b, action), draft);
}

/** Game search in the booking flow: every word typed must appear in the matchup's team names or league. */
export function searchGames<T extends { league: string; home: { name: string }; away: { name: string } }>(games: T[], query: string): T[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return games;
  return games.filter(g => { const text = `${g.home.name} ${g.away.name} ${g.league}`.toLowerCase(); return words.every(w => text.includes(w)); });
}
/** The first question still unanswered when a place or game arrives already chosen. */
export function firstOpenStep(hasPlace: boolean, hasGame: boolean): "place" | "game" | "guests" { return !hasPlace ? "place" : !hasGame ? "game" : "guests"; }
