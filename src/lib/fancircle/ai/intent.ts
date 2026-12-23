// Turns a fan's words into a plan: which agents to ask, about which team, city, day and group size.
import { COMMUNITY_CITIES } from "@/lib/playersTvCommunity";
import { DISCOVERY_CITIES } from "../eventDiscovery";
import { callName } from "./names";
import { PLAYERS_CIRCLE_ATHLETES } from "../playersCircleAthletes";
import type { ScoreLeague } from "../scores";
import { TEAM_PROFILES, type TeamProfile } from "../teamCatalog";
import type { About, AgentId, Day, Plan, Topic } from "./types";

export const NO_TOPIC: Topic = { team: null, city: null, league: null, guests: null, days: [], athlete: null };
const clean = (text: string) => ` ${text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’']/g, "").replace(/[^a-z0-9&]+/g, " ").trim()} `;

/** Team names that are also everyday words count only when the sentence is clearly about the team. */
const EVERYDAY = new Set(["heat", "magic", "wild", "thunder", "jazz", "stars", "sun", "suns", "storm", "sky", "fire", "dream", "union", "wings", "rays", "nets", "reds", "jets", "spurs", "kings", "aces", "liberty", "fever", "bills", "saints", "united", "orange", "blues"]);
const cityName = (place: string) => clean(place.split(",")[0] ?? "").trim();
const NAMES = TEAM_PROFILES.map((team, index) => ({ team, index, full: clean(team.name).trim(), nick: clean(callName(team.name)).trim(), city: cityName(team.place), school: clean(team.name).trim().replace(clean(callName(team.name)).trim(), "").trim() }));
export function findTeam(text: string, mine: string[] = [], city: string | null = null): TeamProfile | null {
  const t = clean(text); let best: { team: TeamProfile; score: number } | null = null;
  for (const n of NAMES) {
    let score = 0;
    if (t.includes(` ${n.full} `)) score = 20 + n.full.length / 100;
    else if (n.nick.length > 2 && t.includes(` ${n.nick} `)) {
      if (EVERYDAY.has(n.nick) && !new RegExp(` (my|our|vs) ${n.nick} | (the|for) ${n.nick} $| ${n.nick} (game|games|tickets?|fans?|vs|score|schedule|watch|play|playing|win|won|lost|news|injury|injuries|standings|record) `).test(t) && t.trim() !== n.nick) continue;
      score = 6 + (n.city && t.includes(` ${n.city} `) ? 5 : 0);
    } else if (n.team.league === "College" && n.school.length > 2 && t.includes(` ${n.school} `) && !NAMES.some(o => o !== n && o.city === n.school)) score = 5;
    if (!score) continue;
    if (mine.includes(n.team.name)) score += 3;
    if (city && n.city === clean(city).trim()) score += 2;
    if (n.team.league === "College") score -= .5;
    if (!best || score > best.score) best = { team: n.team, score };
  }
  return best?.team ?? null;
}

const CITIES = [...new Set([...COMMUNITY_CITIES.filter(c => c.countryCode === "US" || c.name === "Toronto").map(c => c.name), ...DISCOVERY_CITIES.filter(c => !/pending/i.test(c)), ...TEAM_PROFILES.map(t => t.place.split(",")[0]?.trim() ?? "")])].filter(c => c.length > 2).sort((a, b) => b.length - a.length);
/** A city counts when the fan says they are in or near it, or names it on its own; "Chicago Bulls" is a team, not a place. */
export function findCity(text: string, team: TeamProfile | null): string | null {
  const t = clean(text); const named = team ? clean(team.name) : "";
  const found = CITIES.find(c => new RegExp(` (in|near|around|at|to|downtown) ${clean(c).trim()} `).test(t));
  if (found) return found;
  const rest = named.trim() ? t.replace(named, " ") : t;
  return CITIES.find(c => rest.includes(clean(c)) && !(team && clean(team.name).includes(clean(c)))) ?? null;
}

export const LEAGUES: [RegExp, ScoreLeague][] = [[/ wnba /, "WNBA"], [/ nba /, "NBA"], [/ nfl /, "NFL"], [/ (mlb|baseball) /, "MLB"], [/ (nhl|hockey) /, "NHL"], [/ (mls|soccer) /, "MLS"], [/ (college football|cfb|cfp) /, "CFB"], [/ (college basketball|cbb|march madness) /, "CBB"]];
const WORDS: Record<string, number> = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, twenty: 20 };
export function findGuests(text: string): number | null {
  const m = clean(text).match(/ (?:for|party of|group of|with|table for|invite) (\d{1,2}|two|three|four|five|six|seven|eight|nine|ten|twelve|twenty)(?: | people | friends )| (\d{1,2}|two|three|four|five|six|seven|eight|nine|ten|twelve|twenty) (?:people|friends|of us|guests|fans|seats|tickets) /);
  const raw = m?.[1] ?? m?.[2]; if (!raw) return null;
  const n = WORDS[raw] ?? Number(raw); return n >= 1 && n <= 60 ? n : null;
}

const NAMED = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const dayKeyET = (at: number) => new Date(at).toLocaleDateString("en-CA", { timeZone: "America/New_York" });
/** Days the fan named, in Eastern time like every game time in the app. Empty means any day. */
export function findDays(text: string, now: number): Day[] {
  const t = clean(text), DAY = 86400_000, today = new Date(`${dayKeyET(now)}T12:00:00Z`).getTime(), on = (offset: number, label: string): Day => ({ key: new Date(today + offset * DAY).toISOString().slice(0, 10), label });
  const week = new Date(today).getUTCDay();
  if (/ (today|tonight|right now|this evening) /.test(t)) return [on(0, "today")];
  if (/ (yesterday|last night) /.test(t)) return [on(-1, "yesterday")];
  if (/ (tomorrow|tmrw) /.test(t)) return [on(1, "tomorrow")];
  if (/ weekend /.test(t)) return week === 0 ? [on(0, "this weekend")] : [on(6 - week, "this weekend"), on(7 - week, "this weekend")];
  const named = NAMED.findIndex(d => t.includes(` ${d} `) || t.includes(` ${d}s `));
  return named < 0 ? [] : [on((named - week + 7) % 7, `on ${NAMED[named]![0]!.toUpperCase()}${NAMED[named]!.slice(1)}`)];
}

const RULES: [AgentId, RegExp][] = [
  ["planner", / (plan|planner|itinerary|game ?day|gameplan|game plan|whole day|day out|make a day) /],
  ["tickets", / (tickets?|seats?|seatgeek|go to (the|a) game|attend) /],
  ["host", / (host|hosting|throw|organi[sz]e|book|reserve|reservation|set up an? (event|party|watch)|create an? (event|party)) /],
  ["parties", / (watch part(y|ies)|parties|watch with|viewing part(y|ies)|tailgates?|meetups?|events?) /],
  ["restaurants", / (restaurants?|bars?|pubs?|eat|food|wings|dinner|lunch|drinks?|beer|where (to|can (i|we)) watch|places? to watch|somewhere to watch) /],
  ["athletes", / (athletes?|meet and greet|meet (a|the|my) players?|autographs?|signing|clinic|giveaway|players circle|experiences?) /],
  ["community", / (circles?|communit(y|ies)|fans|people|crew|fan groups?|find my|join) /],
  ["sports", / (scores?|scored|schedule|live|winning|won|lost|win|who (is|are)? ?play(s|ing)?|when (do|does|is|are)|whats on|next game|games?|standings|results?|matchup|updates?|news|headlines?|rumou?rs?|trades?|traded|injur(y|ies|ed)|hurt|record|seed|seeding|first place|last place|playoff picture|beat|yesterday|last night) /],
];
const ABOUT: [About, RegExp][] = [
  ["injuries", / (injur(y|ies|ed)|hurt) /],
  ["standings", / (standings|seed|seeding|record|first place|last place|playoff picture) /],
  ["news", / (news|headlines?|rumou?rs?|trades?|traded) /],
  ["results", / (last game|results?|final score|won|lost|beat|did .* (win|lose)) /],
];
export function planFor(text: string, now: number, mine: string[], last: Topic = NO_TOPIC): Plan {
  const t = clean(text);
  const athlete = PLAYERS_CIRCLE_ATHLETES.find(a => { const n = clean(a.name); return t.includes(n) || t.includes(` ${n.trim().split(" ").pop()} `); }) ?? null;
  const team = findTeam(text, mine) , city = findCity(text, team);
  const league = LEAGUES.find(([re]) => re.test(t))?.[1] ?? null, guests = findGuests(text), days = findDays(text, now);
  const invite = / (invite|invites|invitation|send (it|this) to|text my|tell my friends|share (it|this)) /.test(t), map = / (map|near me|nearby|directions) /.test(t);
  let agents = RULES.filter(([, re]) => re.test(t)).map(([id]) => id);
  if (athlete && !agents.includes("athletes")) agents.unshift("athletes");
  // The planner asks the other agents itself; hosting covers the party it creates; a plain word such as "game" gives way to a clearer ask.
  if (agents.includes("planner")) agents = ["planner"];
  if (agents.includes("host")) agents = agents.filter(a => a !== "parties" && a !== "sports" && a !== "community");
  if (agents.length > 1) agents = agents.filter(a => a !== "sports" || / (scores?|schedule|next game|live|standings|results?|updates?|news|injur(y|ies|ed)) /.test(t));
  if (agents.includes("athletes")) agents = agents.filter(a => a !== "parties" && a !== "community");
  if (agents.length > 1 && agents.includes("parties") && agents.includes("community") && !/ circles? /.test(t)) agents = agents.filter(a => a !== "community");
  if (!agents.length && map) agents = ["parties"];
  if (!agents.length && (team || league)) agents = ["sports"];
  if (!agents.length && city) agents = ["parties", "restaurants"];
  if (!agents.length && days.length) agents = ["sports"];
  const follows = agents.length > 0 || invite;
  return { agents: agents.slice(0, 3), invite, map, about: ABOUT.find(([, re]) => re.test(t))?.[0] ?? null, topic: {
    team: team ?? (follows && !league && !athlete && !city ? last.team : null), city: city ?? (follows ? last.city : null), league: league ?? (team ? null : last.league),
    guests: guests ?? (follows ? last.guests : null), days: days.length ? days : follows && !team ? last.days : [], athlete } };
}
