// What a fan told FanCircle they like (sports, kinds of events, city). Kept on this device only until company accounts are connected;
// it shapes the feed and never grants access to anything.
import { useEffect, useState } from "react";
import { shuffled } from "./shuffle";
import type { DiscoveryEvent } from "./eventDiscovery";
import { SCORE_FEEDS, type ScoreGame, type ScoreLeague } from "./scores";

/** `leagues` have game highlights and live scores; `clips` are clip feeds for sports without them; `tags` match event and team sport labels. */
export type SportOption = { id: string; label: string; icon: string; leagues: ScoreLeague[]; clips: string[]; tags: string[] };
export const SPORT_OPTIONS: SportOption[] = [
  { id: "cfb", label: "College Football", icon: "🏈", leagues: ["CFB"], clips: [], tags: ["College"] },
  { id: "nfl", label: "NFL", icon: "🏟️", leagues: ["NFL"], clips: [], tags: ["NFL"] },
  { id: "nba", label: "NBA", icon: "🏀", leagues: ["NBA"], clips: [], tags: ["NBA"] },
  { id: "cbb", label: "College Basketball", icon: "🎓", leagues: ["CBB"], clips: [], tags: ["College"] },
  { id: "wnba", label: "WNBA", icon: "⛹️‍♀️", leagues: ["WNBA"], clips: [], tags: ["WNBA"] },
  { id: "mlb", label: "Baseball", icon: "⚾", leagues: ["MLB"], clips: [], tags: ["MLB"] },
  { id: "nhl", label: "Hockey", icon: "🏒", leagues: ["NHL"], clips: [], tags: ["NHL"] },
  { id: "soccer", label: "Soccer", icon: "⚽", leagues: ["MLS"], clips: [], tags: ["MLS"] },
  { id: "tennis", label: "Tennis", icon: "🎾", leagues: [], clips: ["tennis/atp", "tennis/wta"], tags: ["Tennis"] },
  { id: "golf", label: "Golf", icon: "⛳", leagues: [], clips: ["golf/pga"], tags: ["Golf"] },
  { id: "mma", label: "UFC & MMA", icon: "🥊", leagues: [], clips: ["mma/ufc"], tags: ["MMA"] },
];

export type EventOption = { id: string; label: string; icon: string; matches: (event: DiscoveryEvent) => boolean };
export const EVENT_OPTIONS: EventOption[] = [
  { id: "watch-parties", label: "Watch parties", icon: "📺", matches: e => /watch party|matchday|screening/i.test(e.category) },
  { id: "tailgates", label: "Tailgates & cookouts", icon: "🔥", matches: e => /tailgate|cookout/i.test(e.category) },
  { id: "meetups", label: "Meetups & game nights", icon: "🎉", matches: e => /meetup|social|trivia|bowling|fantasy|esports/i.test(e.category) },
  { id: "active", label: "Get active", icon: "👟", matches: e => /run club|clinic|hoops|skate/i.test(e.category) },
  { id: "athletes", label: "Athlete experiences", icon: "👑", matches: e => e.kind === "premium" },
  { id: "restaurants", label: "Restaurant spots", icon: "🍽️", matches: e => e.isRestaurant },
];

export type FanInterests = { sports: string[]; events: string[]; city: string; done: boolean };
export const NO_INTERESTS: FanInterests = { sports: [], events: [], city: "", done: false };

const chosenSports = (i: FanInterests) => SPORT_OPTIONS.filter(s => i.sports.includes(s.id));
const ALL_LEAGUES = Object.keys(SCORE_FEEDS) as ScoreLeague[];

/** Leagues to fill the feed with (`mine`) and leagues to sprinkle in for discovery (`extra`). No choice yet means every league, college football first. */
export function feedLeagues(i: FanInterests): { mine: ScoreLeague[]; extra: ScoreLeague[] } {
  if (!i.sports.length) return { mine: ["CFB", ...ALL_LEAGUES.filter(l => l !== "CFB")], extra: [] };
  const mine = [...new Set(chosenSports(i).flatMap(s => s.leagues))];
  return { mine, extra: ALL_LEAGUES.filter(l => !mine.includes(l)) };
}

/** Clip feeds for chosen sports that have no game highlights, such as tennis. */
export function feedClipSports(i: FanInterests): SportOption[] { return chosenSports(i).filter(s => s.clips.length); }

/** Whether a sport label on an event or team (for example "NBA" or "College") is one the fan picked. Everything fits until they pick. */
export function likesSport(i: FanInterests, tag: string | undefined): boolean {
  return !i.sports.length || (!!tag && chosenSports(i).some(s => s.tags.includes(tag)));
}

/** An event fits when its sport is one the fan picked and, if they picked kinds of events, it is one of those kinds. */
export function eventFits(i: FanInterests, event: DiscoveryEvent): boolean {
  const kinds = EVENT_OPTIONS.filter(o => i.events.includes(o.id));
  return likesSport(i, event.sport) && (!kinds.length || kinds.some(o => o.matches(event)));
}

export const wantsRestaurants = (i: FanInterests) => !i.events.length || i.events.includes("restaurants") || i.events.includes("watch-parties");

/** The posts for one visit: the most talked-about half is always in, the rest is a different draw each time (`pick` shuffles). */
export function freshViral<T extends { buzz?: number }>(posts: T[], shown: number, pick: (list: T[]) => T[] = shuffled): T[] {
  const ranked = [...posts].sort((a, b) => (b.buzz ?? -1) - (a.buzz ?? -1));
  const sure = Math.ceil(shown / 2);
  return [...ranked.slice(0, sure), ...pick(ranked.slice(sure)).slice(0, shown - sure)];
}
/** One card after every `every` videos; never two cards in a row, none after the last video, and no card repeats. */
export function cardEvery<T>(videos: T[], cards: T[], every = 6): T[] {
  const out: T[] = [];
  videos.forEach((video, i) => {
    out.push(video);
    const card = cards[Math.floor(i / every)];
    if ((i + 1) % every === 0 && i < videos.length - 1 && card !== undefined) out.push(card);
  });
  return out;
}
/** Sponsored and recommended events taking turns, sponsored first. */
export function takeTurns<T>(first: T[], second: T[]): T[] {
  return Array.from({ length: Math.max(first.length, second.length) }, (_, i) => [first[i], second[i]]).flat().filter((x): x is T => x !== undefined);
}

/** Teams in the fan's circles: the teams they follow plus the teams whose main Fan Circle they joined. */
export function circleTeamIds(followedTeams: string[], joinedCircles: string[]): string[] {
  const prefix = "fan-circle-";
  return [...new Set([...followedTeams, ...joinedCircles.filter(id => id.startsWith(prefix)).map(id => id.slice(prefix.length))])];
}
/** Most talked-about first: posts with a buzz score in descending order, with one unscored post (a clip with no game) after every three. */
export function viralFirst<T extends { buzz?: number }>(posts: T[]): T[] {
  const scored = posts.filter(p => typeof p.buzz === "number").sort((a, b) => (b.buzz ?? 0) - (a.buzz ?? 0));
  return mixFeed(scored, posts.filter(p => typeof p.buzz !== "number"));
}

/** A later feed update: only clips not shown yet, most talked-about first. Each post is keyed by its clip, so another clip from a game already in the feed still counts as new. */
export function unseenPosts<T extends { key: string; buzz?: number; highlight: { id: string } }>(posts: T[], seen: ReadonlySet<string>, max = 12): T[] {
  const taken = new Set<string>();
  const fresh = posts.filter(p => !seen.has(p.highlight.id) && !taken.has(p.highlight.id) && Boolean(taken.add(p.highlight.id)));
  return viralFirst(fresh).slice(0, max).map(p => ({ ...p, key: `${p.key}~${p.highlight.id}` }));
}

/** The feed order: everything the fan asked for, with one discovery item after every `every - 1` of theirs. Nothing of theirs is dropped;
 * discovery items left over are only shown when the fan's own picks have nothing to show at all. */
export function mixFeed<T>(mine: T[], extra: T[], every = 4): T[] {
  if (!mine.length) return [...extra];
  const out: T[] = []; let next = 0;
  mine.forEach((item, index) => { out.push(item); if ((index + 1) % (every - 1) === 0 && next < extra.length) out.push(extra[next++] as T); });
  return out;
}

const hash = (text: string) => { let h = 0; for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0; return h; };

/** One real game for today's rivalry card: a live game in the fan's sports first, then one about to start, then other sports, then finished games. The same game all day. */
export function pickRivalry(games: ScoreGame[], mine: ScoreLeague[], day: string): ScoreGame | undefined {
  const groups = [
    games.filter(g => g.state === "in" && mine.includes(g.league)), games.filter(g => g.state === "pre" && mine.includes(g.league)),
    games.filter(g => g.state === "in"), games.filter(g => g.state === "pre"),
    games.filter(g => mine.includes(g.league)), games,
  ];
  const group = groups.find(g => g.length);
  if (!group) return undefined;
  const sorted = [...group].sort((a, b) => a.id.localeCompare(b.id));
  return sorted[hash(day) % sorted.length];
}

/** Start of an event from its calendar date ("2026-12-08") and clock time ("7:00 PM"), in the fan's own time zone. */
export function eventStart(date: string | null, time: string | null): Date | null {
  const d = date?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!d) return null;
  const t = time?.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  const hour = t ? (Number(t[1]) % 12) + (t[3]?.toUpperCase() === "PM" ? 12 : 0) : 12;
  return new Date(Number(d[1]), Number(d[2]) - 1, Number(d[3]), hour, t ? Number(t[2]) : 0);
}

/** "Starts in 3 days", "Starts in 5 hours", "Starts in 20 min", "Happening now" (for three hours after the start), or null once it is over or undated. */
export function countdownLabel(date: string | null, time: string | null, now: Date): string | null {
  const start = eventStart(date, time);
  if (!start) return null;
  const minutes = Math.round((start.getTime() - now.getTime()) / 60000);
  if (minutes < -180) return null;
  if (minutes <= 0) return "Happening now";
  if (minutes < 60) return `Starts in ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `Starts in ${hours} hour${hours === 1 ? "" : "s"}`;
  const days = Math.round(hours / 24);
  return `Starts in ${days} day${days === 1 ? "" : "s"}`;
}

const KEY = "fancircle-interests", CHANGED = "fancircle-interests-change", OPEN = "fancircle-interests-open";
const list = (value: unknown) => Array.isArray(value) ? value.filter((x): x is string => typeof x === "string") : [];
export function readInterests(raw: string | null): FanInterests {
  try {
    const v = JSON.parse(raw ?? "") as Record<string, unknown>;
    return { sports: list(v["sports"]).filter(id => SPORT_OPTIONS.some(s => s.id === id)), events: list(v["events"]).filter(id => EVENT_OPTIONS.some(o => o.id === id)), city: typeof v["city"] === "string" ? v["city"] : "", done: v["done"] === true };
  } catch { return NO_INTERESTS; }
}
export function saveInterests(next: FanInterests) { localStorage.setItem(KEY, JSON.stringify(next)); window.dispatchEvent(new Event(CHANGED)); }
/** Opens the welcome questions again, for example from Profile settings. */
export const openInterests = () => window.dispatchEvent(new Event(OPEN));
export const onOpenInterests = (fn: () => void) => { window.addEventListener(OPEN, fn); return () => window.removeEventListener(OPEN, fn); };

/** The fan's saved interests, or null until this device's copy has been read. */
export function useFanInterests(): FanInterests | null {
  const [value, setValue] = useState<FanInterests | null>(null);
  useEffect(() => {
    const read = () => setValue(readInterests(localStorage.getItem(KEY)));
    read();
    window.addEventListener(CHANGED, read);
    return () => window.removeEventListener(CHANGED, read);
  }, []);
  return value;
}

/** This fan's side in today's rivalry. Session-only and personal: no totals exist until the company backend is connected. */
let rivalrySide: Record<string, string> = {};
const sideListeners = new Set<() => void>();
export const subscribeRivalry = (fn: () => void) => { sideListeners.add(fn); return () => { sideListeners.delete(fn); }; };
export const rivalrySides = () => rivalrySide;
export const backSide = (gameId: string, abbr: string) => { rivalrySide = { ...rivalrySide, [gameId]: abbr }; sideListeners.forEach(fn => fn()); };
