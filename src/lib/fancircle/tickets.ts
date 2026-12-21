// Rules for the Game Tickets screens. Games come from the scores feed; seat layouts, prices and availability are labelled samples until an authorized ticket provider is connected.
import { SCORE_FEEDS, type ScoreGame, type ScoreLeague, type ScoreSide } from "./scores";
import { nickname } from "./homeScreen";

/** The matchup Home and Game Tickets lead with while the scores feed still lists it as upcoming or live. */
export const FEATURED_GAME: { league: ScoreLeague; eventId: string } = { league: "CFB", eventId: "401874298" };
/** True only once a ticket provider supplies authorized inventory; until then nothing can be charged or issued. */
export const TICKET_INVENTORY_VERIFIED = false;
/** SeatGeek partner ID for tracked links; empty until the company's partner account supplies one. */
export const SEATGEEK_PARTNER_ID = "";

export const isScoreLeague = (value: string): value is ScoreLeague => value in SCORE_FEEDS;

export type TicketLevelId = "lower" | "club" | "upper";
export type TicketLevel = { id: TicketLevelId; name: string; price: number; first: number; count: number };
/** Sample "from" prices per level (owner's reference screens), not live inventory. */
export const TICKET_LEVELS: TicketLevel[] = [
  { id: "lower", name: "Lower Level", price: 420, first: 101, count: 24 },
  { id: "club", name: "Club Level", price: 290, first: 201, count: 20 },
  { id: "upper", name: "Upper Level", price: 140, first: 301, count: 28 },
];
export const levelById = (id: string | undefined) => TICKET_LEVELS.find(level => level.id === id);

function hash(text: string): number { let h = 2166136261; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619); return h >>> 0; }

export type SeatSection = { id: string; level: TicketLevel; index: number; available: boolean };
/** An illustrative bowl of sections for one game: the same game always gets the same sample availability. */
export function stadiumSections(gameKey: string): SeatSection[] {
  return TICKET_LEVELS.flatMap(level => Array.from({ length: level.count }, (_, index) => {
    const id = String(level.first + index);
    return { id, level, index, available: hash(`${gameKey}:${id}`) % 5 !== 0 };
  }));
}
export const sectionById = (sections: SeatSection[], id: string | undefined) => sections.find(section => section.id === id);
/** The first open section of a level, for fans who skip the map. */
export const firstOpenSection = (sections: SeatSection[], level: TicketLevelId) => sections.find(section => section.level.id === level && section.available);

export const MAX_TICKETS = 8;
export function clampQty(value: unknown): number { const n = Math.round(Number(value)); return Number.isFinite(n) ? Math.min(MAX_TICKETS, Math.max(1, n)) : 2; }

/** A sample row and run of neighbouring seats in a section, stable for the same section and quantity. */
export function sampleSeats(sectionId: string, qty: number): { row: number; seats: string } {
  const h = hash(`seats:${sectionId}`), first = 1 + (h % 12), count = clampQty(qty);
  return { row: 3 + ((h >>> 8) % 20), seats: count === 1 ? `Seat ${first}` : `Seats ${first}–${first + count - 1}` };
}

/** Order maths: tickets, an 8.1% sample service fee rounded to the dollar, and the total. */
export function ticketTotals(price: number, qty: number): { qty: number; subtotal: number; fees: number; total: number } {
  const count = clampQty(qty), subtotal = price * count, fees = Math.round(subtotal * .081);
  return { qty: count, subtotal, fees, total: subtotal + fees };
}
export const money = (value: number) => `$${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Where real tickets are sold: SeatGeek's own checkout, tracked with the partner ID once there is one. */
export function seatGeekUrl(home: string, away: string, partnerId = SEATGEEK_PARTNER_ID): string {
  const url = `https://seatgeek.com/search?search=${encodeURIComponent(`${home} ${away}`.trim())}`;
  return partnerId ? `${url}&aid=${encodeURIComponent(partnerId)}` : url;
}

/** A purchase is confirmed only with authorized inventory and the provider's own confirmation; anything else is a simulation and charges nothing. */
export function purchaseOutcome(inventoryVerified: boolean, providerConfirmed: boolean): "confirmed" | "simulated" {
  return inventoryVerified && providerConfirmed ? "confirmed" : "simulated";
}

/** Group ticketing through FEVO: the request a circle will send once the company's FEVO account is connected. */
export type GroupTicketRequest = { provider: "fevo"; league: ScoreLeague; eventId: string; circleId: string; size: number; status: "not_connected" | "requested" | "confirmed" };
export function groupTicketRequest(league: ScoreLeague, eventId: string, circleId: string, size: number): GroupTicketRequest {
  return { provider: "fevo", league, eventId, circleId, size: clampQty(size), status: "not_connected" };
}

/** "Miami" for college sides (the feed's school name), "Mavericks" for pro teams. */
export function sideLabel(side: ScoreSide, league: ScoreLeague): string {
  const college = league === "CFB" || league === "CBB";
  const name = college && side.short ? side.short : side.name.split(" ").length > 1 ? nickname(side.name) : side.name;
  return side.rank ? `#${side.rank} ${name}` : name;
}
export const matchupTitle = (game: ScoreGame) => `${sideLabel(game.home, game.league)} vs ${sideLabel(game.away, game.league)}`;

/** "Sat, Dec 19 • 7:30 PM ET": game times on ticket screens are always Eastern. */
export function gameTimeET(date: string | undefined): string {
  const d = date ? new Date(date) : null;
  if (!d || Number.isNaN(d.getTime())) return "Time to be announced";
  const zone = { timeZone: "America/New_York" } as const;
  return `${d.toLocaleDateString("en-US", { ...zone, weekday: "short", month: "short", day: "numeric" })} • ${d.toLocaleTimeString("en-US", { ...zone, hour: "numeric", minute: "2-digit" })} ET`;
}

/** Games tickets can still be bought for: not started, both teams known, soonest first; optionally one league. */
export function upcomingTicketGames(games: ScoreGame[], league?: string): ScoreGame[] {
  const time = (g: ScoreGame) => g.date ? Date.parse(g.date) : Number.MAX_SAFE_INTEGER;
  return games.filter(g => g.state === "pre" && g.home.abbr !== "TBD" && g.away.abbr !== "TBD" && g.home.name && g.away.name && (!league || league === "All" || g.league === league)).sort((a, b) => time(a) - time(b));
}

/** How many days ahead the ticket search looks. */
export const TICKET_SEARCH_DAYS = 7;
/** The days the ticket search covers, as the scores feed names them (`YYYYMMDD`, Eastern time), today first. */
export function ticketSearchDays(now: number, days = TICKET_SEARCH_DAYS): string[] {
  return Array.from({ length: days }, (_, i) => new Date(now + i * 86400_000).toLocaleDateString("en-CA", { timeZone: "America/New_York" }).replaceAll("-", ""));
}
/** One list from several feed reads, each game once. */
export function mergeGames(...lists: ScoreGame[][]): ScoreGame[] {
  const seen = new Map<string, ScoreGame>();
  for (const g of lists.flat()) if (!seen.has(g.id)) seen.set(g.id, g);
  return [...seen.values()];
}
const SPORT_WORDS: Record<ScoreLeague, string> = { NFL: "nfl football", NBA: "nba basketball", NHL: "nhl hockey", WNBA: "wnba basketball", MLB: "mlb baseball", CFB: "ncaa college football cfb", CBB: "ncaa college basketball cbb", MLS: "mls soccer", WCBB: "ncaa women's college basketball wcbb", EPL: "premier league soccer epl", LALIGA: "la liga soccer", SERIEA: "serie a soccer", BUND: "bundesliga soccer", LIGUE1: "ligue 1 soccer", LIGAMX: "liga mx soccer", UCL: "champions league soccer ucl", NWSL: "nwsl soccer" };
/** Upcoming games matching every word typed: team, city, venue, sport, playoff round or date ("sat", "dec 19"). Soonest first. */
export function searchTicketGames(games: ScoreGame[], text: string): ScoreGame[] {
  const words = text.toLowerCase().split(/[^a-z0-9&'.]+/).filter(Boolean);
  if (!words.length) return [];
  return upcomingTicketGames(games).filter(g => {
    const hay = ` ${[g.home.name, g.home.abbr, g.home.short, g.away.name, g.away.abbr, g.away.short, SPORT_WORDS[g.league], g.venue, g.city, g.note, gameTimeET(g.date)].filter(Boolean).join(" ").toLowerCase().replace(/[,•]/g, " ").replace(/\s+/g, " ")}`;
    return words.every(w => hay.includes(` ${w}`));
  });
}

export type TicketSearch = { section?: string; level?: string; qty?: number };
/** Reads the seat choice carried in the address from one ticket step to the next. */
export function readTicketSearch(search: Record<string, unknown>): TicketSearch {
  const out: TicketSearch = {};
  if (typeof search["section"] === "string" || typeof search["section"] === "number") out.section = String(search["section"]);
  if (typeof search["level"] === "string") out.level = search["level"];
  if (search["qty"] !== undefined) out.qty = clampQty(search["qty"]);
  return out;
}

/** The NCAA browsing tile covers both college football and basketball, never a pro league. */
export function ticketSportMatches(league: ScoreLeague, sport: string): boolean {
  return sport === "All" || (sport === "NCAA" ? league === "CFB" || league === "CBB" : league === sport);
}

/** A browsing sport has ticket games only when the scores feed carries it; UFC, F1 and Tennis stay "not connected" instead of showing invented events. */
export function ticketSportConnected(sport: string): boolean {
  return sport === "All" || sport === "NCAA" || isScoreLeague(sport);
}
