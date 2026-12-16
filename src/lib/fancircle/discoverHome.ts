// What the Discover page lists in each section. Everything comes from the shared preview catalog (labelled samples)
// or the live scores feed; nothing here invents members, ratings, distances, prices or availability.
import { DISCOVERY_EVENTS, watchPartyDiscoveryEvent, type DiscoveryEvent } from "./eventDiscovery";
import { WATCH_PARTIES, type WatchPartyPreview } from "./watchParties";
import { TEAM_PROFILES, type TeamProfile } from "./teamCatalog";
import { eventFits, type FanInterests } from "./fanInterests";
import { upcomingTicketGames } from "./tickets";
import type { ScoreGame, ScoreLeague } from "./scores";

export const DISCOVER_CATEGORIES = ["All", "Where to Watch", "Circles", "Watch Parties", "Tickets", "Events", "Near You", "More"] as const;
export type DiscoverCategory = typeof DISCOVER_CATEGORIES[number];
/** Links saved under the old tab name still open Where to Watch. */
export const readCategory = (value: unknown): DiscoverCategory => value === "Restaurants & Bars" ? "Where to Watch" : DISCOVER_CATEGORIES.find(c => c === value) ?? "All";

export type DiscoverSection = "featured" | "deals" | "circles" | "tickets" | "watch" | "restaurants" | "events";
const ALL_SECTIONS: DiscoverSection[] = ["featured", "deals", "circles", "tickets", "watch", "restaurants", "events"];
/** Sections Discover draws itself. Circles, Where to Watch and Tickets open their own existing page instead, and More is a list of links. */
export function discoverSections(category: DiscoverCategory): DiscoverSection[] {
  if (category === "All") return ALL_SECTIONS;
  if (category === "Near You") return ALL_SECTIONS.filter(section => section !== "featured");
  return category === "Watch Parties" ? ["watch"] : category === "Events" ? ["events"] : [];
}

export const cityOf = (place: string) => place.split(",")[0]?.trim() ?? place;
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
const hit = (query: string, ...text: (string | null | undefined)[]) => !query.trim() || text.join(" ").toLowerCase().includes(query.trim().toLowerCase());
export const localDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Items in the fan's city when there are any; otherwise everything, flagged as not local so the page never calls it "near you". */
export function nearFirst<T>(items: T[], city: string, placeOf: (item: T) => string): { items: T[]; local: boolean } {
  const here = items.filter(item => same(cityOf(placeOf(item)), city));
  return here.length ? { items: here, local: true } : { items, local: false };
}

/** Drops sample dates that have already passed, unless that would leave nothing to browse. */
function stillAhead<T>(items: T[], dateOf: (item: T) => string | null, today: string): T[] {
  if (!today) return items;
  const ahead = items.filter(item => { const d = dateOf(item); return !d || d >= today; });
  return ahead.length ? ahead : items;
}
const byDate = (a: string | null, b: string | null) => (a ?? "9999").localeCompare(b ?? "9999");

export type DiscoverInput = { city: string; query: string; today: string; teamNames: string[]; interests: FanInterests };

/** Featured: public experiences in the selected city only, the fan's teams first, then what they said they like, then soonest. */
export function featuredNear({ city, query, today, teamNames, interests }: DiscoverInput, limit = 6) {
  const pool = stillAhead(DISCOVERY_EVENTS.filter(e => e.kind !== "premium" && e.image && same(cityOf(e.city), city) && hit(query, e.title, e.city, e.category, ...e.teams)), e => e.date, today);
  const score = (e: DiscoveryEvent) => (e.teams.some(t => teamNames.includes(t)) ? 2 : 0) + (eventFits(interests, e) ? 1 : 0);
  return { local: pool.length > 0, items: [...pool].sort((a, b) => score(b) - score(a) || byDate(a.date, b.date)).slice(0, limit) };
}

export type WatchPartyCard = { party: WatchPartyPreview; event: DiscoveryEvent };
/** Watch parties only (tailgates, trivia and meetups belong to Upcoming Events). With `everywhere`, every city is listed, the fan's city first. */
export function watchPartiesNear({ city, query, today, teamNames }: DiscoverInput, limit = 10, everywhere = false) {
  const cards: WatchPartyCard[] = WATCH_PARTIES.filter(p => (p.category ?? "Watch Party") === "Watch Party" && hit(query, p.title, p.team, p.withTeam, p.city, p.host, p.venue))
    .map(party => ({ party, event: watchPartyDiscoveryEvent(party) }));
  const ahead = stillAhead(cards, c => c.event.date, today);
  const near = nearFirst(ahead, city, c => c.party.city);
  const mine = (c: WatchPartyCard) => [c.party.team, c.party.withTeam].some(t => t !== undefined && teamNames.includes(t)) ? 1 : 0;
  const order = (list: WatchPartyCard[]) => [...list].sort((a, b) => mine(b) - mine(a) || byDate(a.event.date, b.event.date));
  const items = everywhere && near.local ? [...order(near.items), ...order(ahead.filter(c => !near.items.includes(c)))] : order(near.items);
  return { local: near.local, items: items.slice(0, limit) };
}

/** Community gatherings, festivals and tailgates. Never Players Circle or athlete experiences. */
export function upcomingEvents({ city, query, today }: DiscoverInput, limit = 6) {
  const pool = DISCOVERY_EVENTS.filter(e => e.kind === "community" && e.category !== "Watch Party" && hit(query, e.title, e.city, e.category, ...e.teams));
  const near = nearFirst(stillAhead(pool, e => e.date, today), city, e => e.city);
  return { local: near.local, items: [...near.items].sort((a, b) => byDate(a.date, b.date)).slice(0, limit) };
}

/** Team fan circles in the fan's city, the teams they follow first. With none in the city, the fan's teams and a few others, not called local. */
export function circlesNear({ city, query, teamNames }: Pick<DiscoverInput, "city" | "query" | "teamNames">, limit = 10) {
  const pool = TEAM_PROFILES.filter(t => hit(query, t.name, t.place, t.league));
  const near = nearFirst<TeamProfile>(pool, city, t => t.place);
  const mine = (t: TeamProfile) => teamNames.includes(t.name) ? 1 : 0;
  return { local: near.local, items: near.items.map((team, index) => ({ team, index })).sort((a, b) => mine(b.team) - mine(a.team) || a.index - b.index).slice(0, limit).map(x => x.team) };
}

export type TicketGameCard = { game: ScoreGame; venue: string | null; local: boolean };
/** Upcoming games from the scores feed: home games in the fan's city, then their teams, then their leagues, each soonest first. */
export function ticketGames(games: ScoreGame[], city: string, teamNames: string[], leagues: ScoreLeague[], query = "", limit = 12): TicketGameCard[] {
  const home = (g: ScoreGame) => TEAM_PROFILES.find(t => same(t.name, g.home.name));
  const score = (g: ScoreGame) => (same(cityOf(home(g)?.place ?? ""), city) ? 4 : 0) + ([g.home.name, g.away.name].some(n => teamNames.some(t => same(t, n))) ? 2 : 0) + (leagues.includes(g.league) ? 1 : 0);
  return upcomingTicketGames(games).filter(g => hit(query, g.home.name, g.away.name, g.league, home(g)?.venue, home(g)?.place))
    .map((game, index) => ({ game, index, rank: score(game) })).sort((a, b) => b.rank - a.rank || a.index - b.index).slice(0, limit)
    .map(({ game, rank }) => ({ game, venue: home(game)?.venue ?? null, local: rank >= 4 }));
}
