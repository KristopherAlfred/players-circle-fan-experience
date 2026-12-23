import type { GameFacts, Injury, StandingGroup, Story } from "./insight";
import type { ScoreGame, ScoreLeague } from "../scores";
import type { TeamProfile } from "../teamCatalog";
import type { Trip } from "./trips";
import type { Venue } from "../whereToWatch";
import type { WatchPartyCard } from "../discoverHome";
import type { DiscoveryEvent } from "../eventDiscovery";
import type { TeamCommunity } from "../teamContent";
import type { PlayersCircleAthlete } from "../playersCircleAthletes";
import type { ScheduleGame } from "../teamSchedule";

export const AGENTS = {
  planner: { name: "Game Day Planner", doing: "Building your game day" },
  tickets: { name: "Ticket Discovery", doing: "Looking for games you can get to" },
  community: { name: "Fan Community", doing: "Finding your people" },
  parties: { name: "Watch Party", doing: "Checking watch parties" },
  restaurants: { name: "Restaurant Discovery", doing: "Looking up places to watch" },
  host: { name: "Event Hosting", doing: "Setting up your event" },
  sports: { name: "Sports Intelligence", doing: "Reading the scores" },
  athletes: { name: "Athlete Experience", doing: "Checking athlete events" },
} as const;
export type AgentId = keyof typeof AGENTS;
export const AGENT_IDS = Object.keys(AGENTS) as AgentId[];

export type Day = { key: string; label: string };
/** What the fan is talking about, carried from one question to the next. */
export type Topic = { team: TeamProfile | null; city: string | null; league: ScoreLeague | null; guests: number | null; days: Day[]; athlete: PlayersCircleAthlete | null };
/** What a sports question is really about; null means scores and schedules. */
export type About = "standings" | "news" | "injuries" | "results" | null;
export type Plan = { agents: AgentId[]; topic: Topic; invite: boolean; map: boolean; about?: About };

export type PlanStop = { when: string; title: string; note: string; to?: "tickets" | "watch" | "circle" | "party"; id?: string };
/** Interactive results. Each one is drawn as its own component, never as a paragraph. */
export type Block =
  | { kind: "games"; title: string; games: ScoreGame[] }
  | { kind: "schedule"; title: string; team: TeamProfile; games: ScheduleGame[] }
  | { kind: "tickets"; title: string; games: ScoreGame[] }
  | { kind: "venues"; title: string; city: string; venues: Venue[]; game: string | null; here?: { lat: number; lng: number } | null; stay?: boolean }
  | { kind: "handoff"; title: string; text: string; button: string; site: string; url: string }
  | { kind: "locate"; title: string; then: string; instead: string; city: string }
  | { kind: "trip"; title: string; trip: Trip; hotels: Venue[]; food: Venue[] }
  | { kind: "plans"; title: string }
  | { kind: "map"; title: string; events: DiscoveryEvent[] }
  | { kind: "parties"; title: string; parties: WatchPartyCard[] }
  | { kind: "circles"; title: string; circles: TeamCommunity[] }
  | { kind: "itinerary"; title: string; game: ScoreGame | null; stops: PlanStop[] }
  | { kind: "invite"; title: string; text: string; path: string }
  | { kind: "athletes"; title: string; athletes: PlayersCircleAthlete[] }
  | { kind: "host"; title: string; game: ScoreGame | null; guests: number; city: string }
  | { kind: "confirm"; title: string; action: "rsvp" | "unrsvp"; id: string; label: string; question: string; yes: string; done: string }
  | { kind: "standings"; title: string; groups: StandingGroup[]; mark: string | null }
  | { kind: "news"; title: string; stories: Story[] }
  | { kind: "injuries"; title: string; injuries: Injury[] }
  | { kind: "stats"; title: string; facts: GameFacts }
  | { kind: "memory"; title: string; id: string; text: string }
  | { kind: "ideas"; title: string; ideas: string[] };
/** `ok` is false when something the agent depends on did not answer; `say` then tells the fan what to do instead. */
export type AgentResult = { agent: AgentId; ok: boolean; say: string; blocks: Block[] };

export type Fan = { city: string; teams: string[]; leagues: ScoreLeague[] };
/** The existing FanCircle services the agents read. Passed in, so tests never touch the network. */
export type Services = {
  now: number;
  fan: Fan;
  scores: () => Promise<ScoreGame[]>;
  upcoming: () => Promise<ScoreGame[]>;
  schedule: (team: TeamProfile) => Promise<ScheduleGame[]>;
  venues: (city: string, query: string) => Promise<{ ok: boolean; venues: Venue[] }>;
  circles: () => TeamCommunity[];
  /** Any food or hotels; `near` only once the fan has agreed to share their rough area. */
  places: (ask: { kind: "food" | "stay"; query: string; city: string; beside: string; near: { lat: number; lng: number } | null }) => Promise<{ ok: boolean; venues: Venue[] }>;
  /** Whether place search is set up here at all. */
  canPlace: () => Promise<boolean>;
  here: () => { lat: number; lng: number } | null;
  /** One Eastern day, `2026-12-22`, for games already played. */
  day: (key: string) => Promise<ScoreGame[]>;
  standings: (league: ScoreLeague) => Promise<StandingGroup[]>;
  news: (league: ScoreLeague, team: TeamProfile | null) => Promise<Story[]>;
  injuries: (league: ScoreLeague, team: string) => Promise<Injury[] | null>;
  game: (league: ScoreLeague, id: string) => Promise<GameFacts | null>;
};
