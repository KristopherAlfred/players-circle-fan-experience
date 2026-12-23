// The first-open experience: what to offer a fan for the sports and teams they pick, and how the glass moves. Plain functions, no screen.
import { SPORT_OPTIONS } from "./fanInterests";
import { TEAM_PROFILES, type TeamProfile } from "./teamCatalog";
import { allPreviewCircles, communitiesForTeam, type TeamCommunity } from "./teamContent";
import { callName } from "./ai/names";

/** The leagues to offer teams from, in the order the fan's sports appear. Sports without teams here (tennis, golf) offer every league. */
export function teamLeagues(sports: string[]): string[] {
  const all = [...new Set(SPORT_OPTIONS.flatMap(s => s.tags))].filter(tag => TEAM_PROFILES.some(t => t.league === tag));
  const mine = [...new Set(SPORT_OPTIONS.filter(s => sports.includes(s.id)).flatMap(s => s.tags))].filter(tag => all.includes(tag));
  return mine.length ? mine : all;
}
export function findTeams(query: string, league: string, picked: string[]): TeamProfile[] {
  const q = query.trim().toLowerCase(); if (q) return TEAM_PROFILES.filter(t => `${t.name} ${t.place} ${t.league}`.toLowerCase().includes(q)).slice(0, 60);
  const list = TEAM_PROFILES.filter(t => t.league === league); return [...list.filter(t => picked.includes(t.id)), ...list.filter(t => !picked.includes(t.id))];
}
export type CircleOffer = { circle: TeamCommunity; why: string };
const GROUPS: [string, string[], string][] = [["football-fans", ["nfl", "cfb"], "For football fans"], ["basketball", ["nba", "cbb", "wnba"], "For basketball fans"]];
/** Circles worth joining: the fan's teams first, then their sports, then ones open to everyone. */
export function offerCircles(teams: string[], sports: string[], city: string): CircleOffer[] {
  const all = allPreviewCircles(), out: CircleOffer[] = [], add = (circle: TeamCommunity | undefined, why: string) => { if (circle && !out.some(o => o.circle.id === circle.id)) out.push({ circle, why }); }, by = (id: string) => all.find(c => c.id === id);
  const mine = teams.flatMap(id => TEAM_PROFILES.find(t => t.id === id) ?? []);
  for (const t of mine) add(by(`fan-circle-${t.id}`), `For ${callName(t.name)} fans`);
  for (const t of mine) for (const c of communitiesForTeam(t.id)) add(c, `For ${callName(t.name)} fans`);
  for (const [id, fits, why] of GROUPS) if (fits.some(s => sports.includes(s))) add(by(id), why);
  if (sports.includes("nba")) add(by("preview-chicago-hoops"), "For basketball fans"); if (sports.includes("nfl")) add(by("preview-cowboys-chicago"), "For football fans");
  if (["Dallas", "Houston", "Austin", "San Antonio"].includes(city)) add(by("local-events-tx"), "Near you");
  for (const id of ["athlete-news", "athlete-fan-clubs", "music-culture", "creators"]) add(by(id), "Open to everyone");
  return out.slice(0, 14);
}
export const flip = (list: string[], id: string) => list.includes(id) ? list.filter(x => x !== id) : [...list, id];

// ---- Motion ----
export type Size = { w: number; h: number };
export type Ball = { x: number; y: number; r: number };
/** The dome at rest: a ball so large that only its top shows above the bottom edge. */
export function domeAt({ w, h }: Size): Ball { const r = Math.min(w * .58, 270); return { x: w / 2, y: h * .735 + r, r }; }
/** While a finger drags it: follows the hand with some weight, and starts to gather into a ball. `pull` is pixels upward. */
export function dragAt(size: Size, pull: number): Ball { const rest = domeAt(size), up = Math.max(-26, pull), p = Math.max(0, Math.min(1, up / (size.h * .55))); return { x: rest.x, y: rest.y - up * (up < 0 ? .35 : 1.02), r: rest.r * (1 - .5 * p) }; }
/** Whether letting go launches it: far enough, or quick enough. `speed` is pixels per millisecond upward. */
export const launches = (pull: number, speed: number, h: number) => pull > h * .16 || (pull > 18 && speed > .45);

const smooth = (u: number) => { const x = Math.max(0, Math.min(1, u)); return x * x * (3 - 2 * x); };
const luck = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const FOUNTAIN = 44, RISE_SECONDS = 6;
/** Every fourth ball is a droplet: too small for a picture. */
export const isDroplet = (i: number) => i % 4 === 3;
export const ballSize = (i: number) => isDroplet(i) ? 5 + luck(i + 3) * 9 : 42 + luck(i + 5) * 36;
export type Drop = { x: number; y: number; s: number; o: number; turn: number };
/** Where ball `i` is, `t` seconds after the fountain opened at `from`. Balls leave small and quick, spread as they climb, and drift off the top. */
export function fountainAt(i: number, t: number, from: { x: number; y: number }, { w }: Size, still = false): Drop {
  const age = still ? RISE_SECONDS * (.22 + .72 * ((i * .618) % 1)) : t - (i / FOUNTAIN) * RISE_SECONDS; if (age < 0) return { x: from.x, y: from.y, s: 0, o: 0, turn: 0 };
  const lap = Math.floor(age / RISE_SECONDS), u = (age / RISE_SECONDS) % 1, side = luck(i * 7.3 + lap * 3.1) * 2 - 1, sway = luck(i * 2.9 + lap) * 6.28;
  const climb = 1 - Math.pow(1 - u, 1.65), open = smooth(u / .62);
  return { x: from.x + side * w * .47 * open + Math.sin(u * 5.2 + sway) * 15 * u, y: from.y - climb * (from.y + 80), s: smooth(u / .34), o: smooth(u / .05) * (1 - smooth((u - .9) / .1)), turn: Math.sin(u * 4 + sway) * 13 };
}
