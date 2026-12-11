import { SPONSORED_EVENT_PREVIEWS } from "@/lib/circleEvents/sponsoredEventPreviews";
import { COMMUNITY_CITIES } from "@/lib/playersTvCommunity";
import { TEAM_GROUPS } from "@/lib/playersTvLeagues";
import { TEAM_PROFILES } from "./teamCatalog";
import { WATCH_PARTIES, type WatchPartyPreview } from "./watchParties";

/** Explicit presentation associations, not official affiliations or live event claims. */
export const EVENT_TEAM_IDS: Record<string, string[]> = {
  "preview-cowboys-watch-party": ["team-dallas-cowboys"],
  "preview-bulls-loop": ["team-chicago-bulls"],
  "preview-chiefs-rooftop": ["team-kansas-city-chiefs"],
  "preview-lakers-lounge": ["team-los-angeles-lakers"],
  "preview-cubs-terrace": ["team-chicago-cubs"],
  "preview-hawks-pub": ["team-chicago-blackhawks"],
  "preview-eagles-tavern": ["team-philadelphia-eagles"],
  "travis-kelce-meet-and-greet": ["team-kansas-city-chiefs"],
  "kyrie-irving-shoe-giveaway": ["team-dallas-mavericks"],
  "baylor-watch-party": ["team-baylor-bears"],
  "damian-lillard-three-point-contest": ["team-portland-trail-blazers"],
  "damian-lillard-dallas-meet-and-greet": ["team-portland-trail-blazers"],
};

export type DiscoveryEvent = {
  id: string;
  title: string;
  city: string;
  category: string;
  image: string;
  kind: "community" | "premium";
  status: string;
  date: string | null;
  time: string | null;
  teams: string[];
  sport: string;
  isFree: boolean | null;
  isWatchParty: boolean;
  isRestaurant: boolean;
  location: { lat: number; lng: number } | null;
};

/** Illustrative calendar dates for display-only watch parties; never live schedules. */
const WATCH_PARTY_DATES: Record<string, { date: string; time: string }> = {
  "preview-bulls-loop": { date: "2026-12-08", time: "7:00 PM" },
  "preview-chiefs-rooftop": { date: "2026-12-09", time: "7:30 PM" },
  "preview-lakers-lounge": { date: "2026-12-10", time: "7:00 PM" },
  "preview-cubs-terrace": { date: "2026-12-11", time: "1:00 PM" },
  "preview-hawks-pub": { date: "2026-12-12", time: "6:30 PM" },
  "preview-eagles-tavern": { date: "2026-12-13", time: "4:00 PM" },
};

function sourceCityLocation(city: string) {
  const short = city.split(",")[0]?.trim().toLowerCase() ?? city.toLowerCase();
  const sourceCity = COMMUNITY_CITIES.find(item => item.name.toLowerCase() === short);
  if (sourceCity) return { lat: sourceCity.lat, lng: sourceCity.lng };
  const sourceTeam = TEAM_GROUPS.find(item => item.place.toLowerCase() === city.toLowerCase());
  return sourceTeam ? { lat: sourceTeam.lat, lng: sourceTeam.lng } : null;
}

function previewTime(startsAt: string | null) {
  if (!startsAt) return null;
  return new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: "UTC" }).format(new Date(startsAt));
}

export function watchPartyDiscoveryEvent(party: WatchPartyPreview): DiscoveryEvent {
  const team = TEAM_PROFILES.find(item => item.name === party.team);
  const sampleDate = WATCH_PARTY_DATES[party.id];
  return {
    id: party.id,
    title: party.title,
    city: party.city.split(",")[0] ?? party.city,
    category: party.category ?? "Watch Party",
    image: party.image,
    kind: "community",
    status: party.canonical ? "Draft · venue and schedule pending" : "Sample event · availability not confirmed",
    date: party.date ?? sampleDate?.date ?? null,
    time: party.time ?? sampleDate?.time ?? null,
    teams: [party.team],
    sport: team?.league ?? "Sports",
    isFree: party.free === undefined ? true : party.free,
    isWatchParty: party.watchParty ?? true,
    isRestaurant: party.restaurant ?? true,
    location: sourceCityLocation(party.city),
  };
}

const communityEvents: DiscoveryEvent[] = WATCH_PARTIES.map(watchPartyDiscoveryEvent);

const premiumEvents: DiscoveryEvent[] = SPONSORED_EVENT_PREVIEWS.map(event => {
  const teamIds = EVENT_TEAM_IDS[event.id] ?? [];
  const teams = teamIds.flatMap(id => {
    const team = TEAM_PROFILES.find(item => item.id === id);
    return team ? [team] : [];
  });
  return {
    id: event.id,
    title: event.title,
    city: event.city || "Location pending",
    category: event.event_type,
    image: event.hero_image_url || "",
    kind: "premium",
    status: "Players Circle design preview · not a live event",
    date: event.starts_at?.slice(0, 10) ?? null,
    time: previewTime(event.starts_at),
    teams: teams.map(team => team.name),
    sport: event.id === "sloane-stephens-tennis-clinic" ? "Tennis" : teams[0]?.league ?? event.event_type,
    isFree: event.id === "damian-lillard-dallas-meet-and-greet" ? true : null,
    isWatchParty: event.event_type === "Watch Party",
    isRestaurant: false,
    location: sourceCityLocation(event.city),
  };
});

function separateOverlappingPins(events: DiscoveryEvent[]): DiscoveryEvent[] {
  const cityCounts = new Map<string, number>();
  return events.map(event => {
    if (!event.location) return event;
    const index = cityCounts.get(event.city) ?? 0;
    cityCounts.set(event.city, index + 1);
    if (index === 0) return event;
    const angle = (index - 1) * 2.4;
    return { ...event, location: { lat: event.location.lat + Math.sin(angle) * .025, lng: event.location.lng + Math.cos(angle) * .025 } };
  });
}

/** One shared preview catalog for Home, Calendar, Explore, Map and team pages. */
/** Owner's order for the sponsored cards wherever they are listed: Travis Kelce (State Farm), Baylor (Dr Pepper), Kyrie Irving (DICK'S), then the rest. */
export const SPONSOR_LEAD = ["travis-kelce-meet-and-greet", "baylor-watch-party", "kyrie-irving-shoe-giveaway"];
export function sponsorsInOrder<T extends { id: string }>(events: T[]): T[] {
  const place = (id: string) => { const i = SPONSOR_LEAD.indexOf(id); return i < 0 ? SPONSOR_LEAD.length : i; };
  return events.map((event, index) => ({ event, index })).sort((a, b) => place(a.event.id) - place(b.event.id) || a.index - b.index).map(x => x.event);
}
export const DISCOVERY_EVENTS: DiscoveryEvent[] = separateOverlappingPins([...communityEvents, ...sponsorsInOrder(premiumEvents)]);

export type DiscoveryFilters = {
  query?: string;
  city?: string;
  kind?: "all" | "community" | "premium";
  team?: string;
  sport?: string;
  date?: string;
  freeOnly?: boolean;
  watchPartiesOnly?: boolean;
  restaurantsOnly?: boolean;
};

/** `events` narrows the search to a set such as one circle's events; by default it is the whole catalog. */
export function filterDiscoveryEvents(filters: DiscoveryFilters, events: DiscoveryEvent[] = DISCOVERY_EVENTS) {
  const normalizedQuery = filters.query?.trim().toLowerCase() ?? "";
  const normalizedCity = filters.city?.trim().toLowerCase() ?? "";
  return events.filter(event => {
    const searchable = `${event.title} ${event.city} ${event.category} ${event.teams.join(" ")} ${event.sport}`.toLowerCase();
    return (!normalizedCity || normalizedCity === "all cities" || event.city.split(",")[0]?.trim().toLowerCase() === normalizedCity) &&
      (!filters.kind || filters.kind === "all" || event.kind === filters.kind) &&
      (!filters.team || filters.team === "All teams" || event.teams.includes(filters.team)) &&
      (!filters.sport || filters.sport === "All sports" || event.sport === filters.sport) &&
      (!filters.date || event.date === filters.date) &&
      (!filters.freeOnly || event.isFree === true) &&
      (!filters.watchPartiesOnly || event.isWatchParty) &&
      (!filters.restaurantsOnly || event.isRestaurant) &&
      searchable.includes(normalizedQuery);
  });
}

/** Existing Home search keeps its original city-first ordering and API. */
export function findDiscoveryEvents(query: string, city: string, kind: "all" | "community" | "premium" = "all") {
  return filterDiscoveryEvents({ query, city, kind });
}

export const DISCOVERY_CITIES = [...new Set(DISCOVERY_EVENTS.map(event => event.city.split(",")[0] ?? event.city))].sort();
export const DISCOVERY_TEAMS = [...new Set(DISCOVERY_EVENTS.flatMap(event => event.teams))].sort();
export const DISCOVERY_SPORTS = [...new Set(DISCOVERY_EVENTS.map(event => event.sport))].sort();
export const DISCOVERY_DATE_OPTIONS = [...new Set(DISCOVERY_EVENTS.flatMap(event => event.date ? [event.date] : []))].sort();
export const DEFAULT_DISCOVERY_DATE = DISCOVERY_DATE_OPTIONS.find(date => date >= "2026-12-07") ?? DISCOVERY_DATE_OPTIONS[0] ?? "";

export function formatEventDate(date: string | null, long = false) {
  if (!date) return "Date pending";
  return new Intl.DateTimeFormat("en-US", long
    ? { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" }
    : { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" }
  ).format(new Date(`${date}T12:00:00Z`));
}
