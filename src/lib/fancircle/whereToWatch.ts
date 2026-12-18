// Rules for the Where to Watch pages. Restaurants come from Google Places, games from the scores feed and watch parties
// from the shared preview catalog (labelled samples). Nothing here invents a confirmation, attendance, rating or reservation.
import type { BookingStatus } from "./contracts";
import type { ScoreGame, ScoreLeague } from "./scores";
import { upcomingTicketGames } from "./tickets";
import type { WatchPartyCard } from "./discoverHome";

export type Venue = { id: string; name: string; address: string; kind: string | null; location: { lat: number; lng: number } | null; rating: number | null; ratingCount: number | null; openNow: boolean | null; mapsUrl: string | null; photo: string | null; photoCredit: string | null; price?: string | null };
export type VenueDetail = Venue & { hours: string[]; phone: string | null; website: string | null; amenities: string[] };

/**
 * What a venue has agreed with FanCircle. Filled only from the company backend once it is connected; being a sports bar,
 * or Google saying a place is good for watching sports, never puts a venue here.
 */
export type VenueConfirmation = { venueId: string; gameKey: string; audio: boolean; partner: boolean };
export const VENUE_CONFIRMATIONS: VenueConfirmation[] = [];
export type VenueStanding = "listed" | "confirmed" | "partner";
export function venueStanding(venueId: string, confirmations: VenueConfirmation[] = VENUE_CONFIRMATIONS): VenueStanding {
  const mine = confirmations.filter(c => c.venueId === venueId);
  return mine.some(c => c.partner) ? "partner" : mine.length ? "confirmed" : "listed";
}
export const STANDING_LABEL: Record<VenueStanding, string> = { listed: "Found on Google · no game confirmed", confirmed: "Game confirmed by venue", partner: "FanCircle partner venue" };

export const WATCH_FILTERS = ["For You", "Near Me", "Game Confirmed", "Watch Parties", "Open Now"] as const;
export type WatchFilter = typeof WATCH_FILTERS[number];
export const readWatchFilter = (value: unknown): WatchFilter => WATCH_FILTERS.find(f => f === value) ?? "For You";

export const gameKey = (game: Pick<ScoreGame, "league" | "eventId">) => `${game.league}:${game.eventId}`;
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Upcoming games for the top rail: the fan's teams first, then their leagues, soonest first. */
export function watchGames(games: ScoreGame[], teamNames: string[], leagues: ScoreLeague[], limit = 12): ScoreGame[] {
  const score = (g: ScoreGame) => ([g.home.name, g.away.name].some(n => teamNames.some(t => same(t, n))) ? 2 : 0) + (leagues.includes(g.league) ? 1 : 0);
  return upcomingTicketGames(games).map((game, index) => ({ game, index, rank: score(game) })).sort((a, b) => b.rank - a.rank || a.index - b.index).slice(0, limit).map(x => x.game);
}

export function milesBetween(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const rad = (d: number) => d * Math.PI / 180;
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 7917.5 * Math.asin(Math.sqrt(h));
}
/** Directory radius applies to every listing; unknown coordinates never count as nearby. */
export const DEFAULT_VENUE_RADIUS = 10;
export function nearbyVenues(venues: Venue[], center: { lat: number; lng: number } | null, radius: number): Venue[] {
  if (!center || !Number.isFinite(radius) || radius <= 0) return [];
  return venues.filter(v => v.location && milesBetween(center, v.location) <= radius)
    .sort((a, b) => milesBetween(center, a.location!) - milesBetween(center, b.location!) || a.name.localeCompare(b.name));
}

export const milesLabel = (miles: number) => miles < 10 ? `${miles.toFixed(1)} mi` : `${Math.round(miles)} mi`;

/**
 * The venues a filter shows. "Game Confirmed" keeps only venues that confirmed a game. A chosen game keeps every place
 * (owner request: picking a game must still show restaurants) with the venues that confirmed that game first; `confirmed`
 * counts them, so the page can say none has confirmed it instead of implying a nearby bar is showing the game.
 */
export function venuesFor(venues: Venue[], filter: WatchFilter, chosenGame: string | null, here: { lat: number; lng: number } | null, confirmations: VenueConfirmation[] = VENUE_CONFIRMATIONS): { items: Venue[]; confirmedOnly: boolean; confirmed: number } {
  const confirmedOnly = filter === "Game Confirmed";
  const has = (v: Venue) => confirmations.some(c => c.venueId === v.id && (!chosenGame || c.gameKey === chosenGame));
  let items = venues;
  if (confirmedOnly) items = items.filter(has);
  if (filter === "Open Now") items = items.filter(v => v.openNow === true);
  if (filter === "Near Me" && here) items = [...items].sort((a, b) => (a.location ? milesBetween(here, a.location) : Infinity) - (b.location ? milesBetween(here, b.location) : Infinity));
  if (chosenGame && !confirmedOnly) items = [...items.filter(has), ...items.filter(v => !has(v))];
  return { items, confirmedOnly, confirmed: items.filter(has).length };
}

/** Watch parties for a chosen game: only those whose team plays in it. */
export function partiesForGame(cards: WatchPartyCard[], game: ScoreGame | undefined): WatchPartyCard[] {
  return game ? cards.filter(c => same(c.party.team, game.home.name) || same(c.party.team, game.away.name)) : cards;
}

/**
 * Watch-party capacity is the number of seats the venue confirmed for the organizer, never the size of the room.
 * A 50-seat room with 45 confirmed seats and 32 RSVPs reads "32 attending · 13 spots left".
 */
export function partySpots(confirmedSeats: number, rsvps: number): { attending: number; left: number; label: string } {
  const seats = Math.max(0, Math.floor(confirmedSeats)), attending = Math.min(seats, Math.max(0, Math.floor(rsvps))), left = seats - attending;
  return { attending, left, label: `${attending} attending · ${left} ${left === 1 ? "spot" : "spots"} left` };
}

/** How a seating request reads to fans and organizers. Only a venue-confirmed or published request counts as a reservation. */
export const REQUEST_LABEL: Record<BookingStatus, string> = { draft: "Not sent", pending_venue: "Pending", changes_proposed: "Changes Requested", venue_confirmed: "Confirmed", published: "Confirmed", declined: "Declined", cancelled: "Cancelled" };
export const isConfirmedReservation = (status: BookingStatus) => status === "venue_confirmed" || status === "published";

/** Proposed Host membership. Not active: no billing is configured or approved, so nothing is charged. */
export const HOST_MEMBERSHIP = { price: 40, period: "year", active: false } as const;

/**
 * Restaurants ranked from what Google reports: the rating, steadied by how many people left one, so 4.9 from a dozen
 * reviews does not outrank 4.6 from thousands. A place with no Google rating is listed last without a rank; nothing is invented.
 */
export type RankedVenue = { venue: Venue; rank: number | null; score: number | null };
export function rankVenues(venues: Venue[], steady = 150): RankedVenue[] {
  const rated = venues.filter(v => v.rating !== null);
  const mean = rated.length ? rated.reduce((sum, v) => sum + (v.rating ?? 0), 0) / rated.length : 0;
  const scored = rated.map(venue => { const n = Math.max(0, venue.ratingCount ?? 0); return { venue, score: (n * (venue.rating ?? 0) + steady * mean) / (n + steady) }; })
    .sort((a, b) => b.score - a.score || (b.venue.ratingCount ?? 0) - (a.venue.ratingCount ?? 0) || a.venue.name.localeCompare(b.venue.name));
  return [...scored.map((x, i) => ({ ...x, rank: i + 1 })), ...venues.filter(v => v.rating === null).map(venue => ({ venue, rank: null, score: null }))];
}
/** 2,072 reviews reads "2k", as on the score badge. */
export const compactCount = (n: number) => n >= 1_000_000 ? `${Math.floor(n / 100_000) / 10}m` : n >= 1000 ? `${Math.floor(n / 1000)}k` : String(n);

/** The sections of a restaurant's page. */
export const VENUE_TABS = [["overview", "Overview"], ["games", "Upcoming Games"], ["parties", "Watch Parties"], ["deals", "Deals & Coupons"], ["info", "Location & Information"]] as const;
export type VenueTab = typeof VENUE_TABS[number][0];
export const readVenueTab = (value: unknown): VenueTab => VENUE_TABS.find(t => t[0] === value)?.[0] ?? "overview";
