// Data rules for the Home screen (Live Now + Your Next Game). Everything shown comes from the scores feed or the preview catalog; nothing is invented.
import type { ScoreGame, ScoreLeague } from "./scores";
import { TEAM_PROFILES } from "./teamCatalog";
import { communitiesForTeam } from "./teamContent";
import { WATCH_PARTIES } from "./watchParties";
import type { ScheduleGame } from "./teamSchedule";

const byName = (name: string) => TEAM_PROFILES.find(team => team.name.toLowerCase() === name.toLowerCase());
const involves = (game: ScoreGame, names: string[]) => names.some(n => [game.home.name, game.away.name].some(side => side.toLowerCase() === n.toLowerCase()));

/** "Dallas Mavericks" -> "Mavericks": drops the catalog city, or falls back to the last word. */
export function nickname(name: string): string {
  const city = byName(name)?.place.split(",")[0]?.trim();
  if (city && name.toLowerCase().startsWith(`${city.toLowerCase()} `)) return name.slice(city.length + 1);
  return name.trim().split(/\s+/).pop() ?? name;
}

/** Live Now row: games in progress (or every game today with `all`). A verified fan sees only their own team's game. */
export function liveNowGames(games: ScoreGame[], homeTeamName: string | null, all = false): ScoreGame[] {
  const mine = homeTeamName ? games.filter(g => involves(g, [homeTeamName])) : games;
  const live = mine.filter(g => g.state === "in");
  return all || !live.length ? mine : live;
}

/** The next game from today's scores: a followed team's first, then the fan's leagues, then any. A verified fan gets only their own team's. */
export function pickNextGame(games: ScoreGame[], teamNames: string[], leagues: ScoreLeague[], strict: boolean): ScoreGame | undefined {
  const time = (g: ScoreGame) => g.date ? Date.parse(g.date) : Number.MAX_SAFE_INTEGER;
  const upcoming = games.filter(g => g.state === "pre" && g.home.abbr !== "TBD" && g.away.abbr !== "TBD").sort((a, b) => time(a) - time(b));
  const live = games.filter(g => g.state === "in");
  const mine = [...upcoming, ...live].find(g => involves(g, teamNames));
  if (mine || strict) return mine;
  return upcoming.find(g => leagues.includes(g.league)) ?? upcoming[0] ?? live[0];
}

/** A team's next scheduled game, for when it does not play today. */
export function nextScheduled(games: ScheduleGame[], now = Date.now()): ScheduleGame | undefined {
  return games.filter(g => g.state === "pre" && Date.parse(g.date) > now).sort((a, b) => Date.parse(a.date) - Date.parse(b.date))[0];
}

/** "Today • 7:30 PM", "Tomorrow • 7:30 PM" or "Sat, Dec 19 • 7:30 PM", in the fan's own time zone. */
export function gameWhen(date: string | undefined, now = new Date()): string {
  const d = date ? new Date(date) : null;
  if (!d || Number.isNaN(d.getTime())) return "Time to be announced";
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(d) - day(now)) / 86_400_000);
  const label = diff === 0 ? "Today" : diff === 1 ? "Tomorrow" : d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  return `${label} • ${d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
}

/** Counts for the matchup card from the preview catalog. Fans going stays unknown until company accounts are connected. */
export function matchupCounts(teamNames: string[]): { fansGoing: number | null; circles: number; watchParties: number; teamIds: string[] } {
  const teams = teamNames.map(byName).filter(team => !!team);
  const circles = new Set(teams.flatMap(team => communitiesForTeam(team.id).map(circle => circle.id)));
  const names = teams.map(team => team.name);
  return { fansGoing: null, circles: circles.size, watchParties: WATCH_PARTIES.filter(party => names.includes(party.team)).length, teamIds: teams.map(team => team.id) };
}

/** How far a carousel card sits from the centre, from just above -count/2 to count/2, wherever the endless position has got to. 0 is the front card. */
export function carouselOffset(index: number, position: number, count: number): number {
  const d = (((index - position) % count) + count) % count;
  return d > count / 2 ? d - count : d;
}

/** Where a released swipe settles: a deliberate drag or a quick flick (velocity in cards per second) turns a card; tiny slow movements settle back. */
export function carouselSnap(from: number, position: number, velocity = 0): number {
  const start = Math.round(from), moved = position - from;
  if (Math.abs(moved) <= .16) return Math.abs(velocity) > 2.2 && moved * velocity > 0 ? start + Math.sign(velocity) : start;
  const target = Math.round(position);
  return target === start ? start + Math.sign(moved) : target;
}

/** One two-finger trackpad gesture over the carousel, from its first wheel event until the wheel goes quiet. */
export type WheelSwipe = { axis: "x" | "y" | null; sumX: number; sumY: number; travel: number; done: boolean; last: number };
export const newWheelSwipe = (): WheelSwipe => ({ axis: null, sumX: 0, sumY: 0, travel: 0, done: false, last: 0 });
export type WheelSwipeStep = { capture: boolean; move: number | null; turn: -1 | 0 | 1; restart: boolean };

/**
 * Feeds one wheel event (in px) into the gesture. The gesture locks to its dominant axis: vertical ones stay with the page
 * (capture false); horizontal ones are captured whole, follow the fingers (move, in cards, never past one card) and turn
 * exactly one card. The momentum tail after a turn is swallowed; only a clearly stronger push starts another swipe (restart).
 */
export function wheelSwipeStep(s: WheelSwipe, dx: number, dy: number, step: number): WheelSwipeStep {
  const idle: WheelSwipeStep = { capture: false, move: null, turn: 0, restart: false };
  if (!s.axis) {
    s.sumX += dx; s.sumY += dy;
    if (Math.max(Math.abs(s.sumX), Math.abs(s.sumY)) < 3) return idle;
    s.axis = Math.abs(s.sumX) > Math.abs(s.sumY) ? "x" : "y";
    if (s.axis === "x") dx = s.sumX;
  }
  if (s.axis === "y") return idle;
  const size = Math.abs(dx);
  let restart = false;
  if (s.done) {
    const fresh = size > s.last * 1.6 + 6;
    s.last = size;
    if (!fresh) return { capture: true, move: null, turn: 0, restart: false };
    s.done = false; s.travel = 0; restart = true;
  }
  s.last = size;
  s.travel = Math.max(-1, Math.min(1, s.travel + dx / step));
  if (Math.abs(s.travel) >= 1) { s.done = true; return { capture: true, move: null, turn: s.travel > 0 ? 1 : -1, restart }; }
  return { capture: true, move: s.travel, turn: 0, restart };
}
