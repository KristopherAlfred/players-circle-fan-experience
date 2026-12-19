import raw from "./content.gen.json";

// Photos and logos are the website's own files, served from the FanCircle site.
const HOST = "https://fancircle.playerstv.com";
export const img = (path?: string | null) => (!path ? undefined : path.startsWith("http") ? path : HOST + path);

export type FanEvent = {
  id: string;
  title: string;
  city: string;
  category: string;
  image: string;
  status: string;
  date: string | null;
  time: string | null;
  teams: string[];
  isWatchParty: boolean;
  venue: string | null;
  host: string | null;
  logo: string | null;
  /** Watch parties only: the agreed sound, and illustrative seat numbers that are never real bookings. */
  sound?: string | null;
  reserved?: number | null;
  rsvps?: number | null;
  /** An approximate sample city position, never a venue address. */
  location?: { lat: number; lng: number } | null;
  /** Players Circle member events: shown, never opened without a verified membership. */
  locked: boolean;
  description?: string;
};
export type Team = { id: string; name: string; league: string; place: string; logo: string; cover: string; venue: string | null };
/** A labelled demo offer: no restaurant or provider has agreed to it and nothing can be bought. */
export type RawOffer = {
  id: string; providerId: "fancircle" | "groupon" | "sponsor" | "loyalty"; kind: "coupon" | "voucher" | "external"; venueName: string; partyId: string | null;
  gameDay: boolean; title: string; description: string; image: string; originalPrice: number | null; price: number | null; savePercent: number;
  soldOut: boolean; eligibility: string[]; redemption: string[]; terms: string[];
};
export type Restaurant = { id: string; name: string; detail: string; image: string };
export type Athlete = { id: string; name: string; sport: string; photo: string; cover: string };

/** A sample game-day listing: what hosts and venues will post around a game. Never a confirmed event. */
export type GameDayIdea = { id: string; phase: "before" | "during" | "after"; kind: "tailgate" | "special" | "players" | "party" | "meetup" | "family" | "watch-party" | "perk"; title: string; note: string; premium: boolean };
type RawEvent = Omit<FanEvent, "locked"> & { kind: string };
type RawPlayersEvent = { id: string; title: string; type: string; description: string; venue: string; city: string; startsAt: string | null; image: string; note: string | null; group: string };
const data = raw as unknown as {
  events: RawEvent[];
  teams: Team[];
  athletes: Athlete[];
  playersCircle: RawPlayersEvent[];
  restaurants: Restaurant[];
  offers: RawOffer[];
  fan: { name: string; handle: string; bio: string; city: string; teams: string[]; avatar: string; cover: string };
  gameDay: { labels: Record<GameDayIdea["phase"], string>; tailgateLeagues: string[]; tailgate: GameDayIdea[]; going: GameDayIdea[]; watching: GameDayIdea[] };
  home: { tickets: string; watch: string; bars: string; circles: string; logo: string; logoDark: string; intro: string; sports: { name: string; photo: string; logo: string }[]; featured: { league: string; eventId: string; art: string; heads: string; playoff: string; homeMark: string; awayMark: string } };
};

const pad = (n: number) => String(n).padStart(2, "0");
export const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const playersEvents: FanEvent[] = data.playersCircle.map((e) => {
  const d = e.startsAt ? new Date(e.startsAt) : null;
  const h = d ? d.getHours() : 0;
  return {
    id: e.id, title: e.title, city: e.city, category: e.type, image: e.image, description: e.description,
    status: e.note ?? "Players Circle design preview", teams: [], isWatchParty: false, venue: e.venue, host: null, logo: null, locked: true,
    date: d ? dayKey(d) : null,
    time: d ? `${h % 12 || 12}:${pad(d.getMinutes())} ${h < 12 ? "AM" : "PM"}` : null,
  };
});
const allEvents: FanEvent[] = data.events.map(({ kind, ...e }) => ({ ...e, locked: kind === "premium" }));

/** Dated events from today on first, soonest first, then the ones still waiting on a date. */
export function upcoming(events: FanEvent[], now = new Date()): FanEvent[] {
  const today = dayKey(now);
  const dated = events.filter((e) => e.date && e.date >= today).sort((a, b) => (a.date! + a.id).localeCompare(b.date! + b.id));
  const open = events.filter((e) => !e.date);
  return dated.length + open.length ? [...dated, ...open] : events;
}

export const EVENTS = allEvents.filter((e) => !e.locked);
export const PLAYERS_EVENTS = playersEvents;
export const PLAYERS_FILTERS = ["All", "Events", "Experiences", "Giveaways"] as const;
const playersGroup = new Map(data.playersCircle.map((e) => [e.id, e.group]));
/** Players Circle events under one chip, grouped as the website groups them. "All" never drops a card. */
export const playersEventsIn = (filter: string) => (filter === "All" ? playersEvents : playersEvents.filter((e) => playersGroup.get(e.id) === filter));
export const TEAMS = data.teams;
export const ATHLETES = data.athletes;
export const RESTAURANTS = data.restaurants;
export const RAW_OFFERS = data.offers;
export const FAN = data.fan;
export const HOME = data.home;
export const GAME_DAY = data.gameDay;
/** The team page behind a name from the scores feed, matched as the website does. */
export const teamByName = (name: string) => TEAMS.find((t) => t.name.toLowerCase() === name.toLowerCase());
export const LEAGUES = ["All", "NFL", "NBA", "MLB", "NHL", "MLS", "WNBA", "College"] as const;

export const eventById = (id: string) => playersEvents.find((e) => e.id === id) ?? allEvents.find((e) => e.id === id);
export const teamById = (id: string) => TEAMS.find((t) => t.id === id);
export const eventsForTeam = (name: string) => EVENTS.filter((e) => e.teams.includes(name));

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "Sat, Dec 20" for a `YYYY-MM-DD` day, or "Date to be announced". */
export function dayLabel(date: string | null): string {
  if (!date) return "Date to be announced";
  const [y, m, d] = date.split("-").map(Number);
  const when = new Date(y, m - 1, d);
  return `${DAYS[when.getDay()]}, ${MONTHS[m - 1]} ${d}`;
}

export function searchEvents(events: FanEvent[], text: string): FanEvent[] {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return events;
  return events.filter((e) => {
    const hay = [e.title, e.city, e.category, e.venue ?? "", ...e.teams].join(" ").toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}
export function searchTeams(league: string, text: string): Team[] {
  const q = text.trim().toLowerCase();
  return TEAMS.filter((t) => (league === "All" || t.league === league) && (!q || `${t.name} ${t.place}`.toLowerCase().includes(q)));
}

/** Teams based in a city, for "Circles Near You". */
export const teamsIn = (city: string) => TEAMS.filter((t) => t.place.toLowerCase().startsWith(city.toLowerCase()));
