// Follows the fan's chosen team in the scores feed and turns changes into short updates. Nothing is announced that the feed did not report.
import { gameForTeam, loadLeagueScores, type ScoreGame, type ScoreLeague } from "../scores";
import { scheduleLeague } from "../teamSchedule";
import { gameTimeET } from "../tickets";
import type { TeamProfile } from "../teamCatalog";
import { callName } from "./names";

/** The leagues a team plays in. Colleges are followed in football and basketball. */
export function teamLeagues(team: Pick<TeamProfile, "league" | "sourceUrl">): ScoreLeague[] {
  if (team.league === "College") return ["CFB", "CBB"];
  const league = scheduleLeague(team.sourceUrl); return league ? [league] : [];
}
/** The team's game today, live first; undefined when it has none. Throws only when every league failed. */
export async function loadTeamGame(team: TeamProfile): Promise<ScoreGame | undefined> {
  const lists = await Promise.allSettled(teamLeagues(team).map(loadLeagueScores));
  if (lists.length && lists.every(l => l.status === "rejected")) throw new Error("scores unavailable");
  const found = lists.flatMap(l => { const g = l.status === "fulfilled" ? gameForTeam(l.value, team.name) : undefined; return g ? [g] : []; });
  return found.find(g => g.state === "in") ?? found.find(g => g.state === "pre") ?? found[0];
}
const sides = (game: ScoreGame, name: string) => game.home.name.toLowerCase() === name.toLowerCase() ? { me: game.home, them: game.away } : { me: game.away, them: game.home };

export type TeamUpdate = { kind: "start" | "score" | "against" | "final"; text: string; mood: "excited" | "success" | "error" | "greeting" };
/** What changed between two looks at the same game, in the fan's team's words; null when nothing worth saying did. */
export function teamUpdate(before: ScoreGame | undefined, after: ScoreGame | undefined, teamName: string): TeamUpdate | null {
  if (!before || !after || before.id !== after.id) return null;
  const { me, them } = sides(after, teamName), old = sides(before, teamName), us = callName(me.name || teamName), foe = callName(them.name);
  const mine = Number(me.score), theirs = Number(them.score); if (![mine, theirs].every(Number.isFinite)) return null;
  const line = `${mine}-${theirs}`;
  if (after.state === "post" && before.state !== "post") return mine > theirs ? { kind: "final", text: `Final! ${us} win ${line} over the ${foe}.`, mood: "excited" } : mine === theirs ? { kind: "final", text: `Final: ${us} and ${foe} draw ${line}.`, mood: "greeting" } : { kind: "final", text: `Final: ${us} fall ${line} to the ${foe}. We'll get the next one.`, mood: "error" };
  if (after.state === "in" && before.state === "pre") return { kind: "start", text: `${us} and ${foe} are underway!`, mood: "greeting" };
  if (after.state !== "in") return null;
  const up = mine - Number(old.me.score || 0), down = theirs - Number(old.them.score || 0);
  const standing = mine > theirs ? `${us} lead ${line}` : mine < theirs ? `${us} trail ${line}` : `All square, ${line}`;
  if (up > 0) return { kind: "score", text: `${us} score! ${standing}. ${after.detail}`.trim(), mood: "excited" };
  if (down > 0) return { kind: "against", text: `${foe} score. ${standing}. ${after.detail}`.trim(), mood: "greeting" };
  return null;
}
/** Basketball scores change every few seconds, so it speaks up at most once in this many milliseconds, except for a start or a final. */
export const quietFor = (league: ScoreLeague) => ["NBA", "WNBA", "CBB", "WCBB"].includes(league) ? 240_000 : 0;
/** How soon to look again: often while live, slowly before a game, rarely on a day off. */
export function nextLook(game: ScoreGame | undefined, now = Date.now()): number {
  if (!game) return 30 * 60_000;
  if (game.state === "in") return 30_000;
  if (game.state === "post") return 30 * 60_000;
  const wait = Date.parse(game.date ?? "") - now; return Number.isFinite(wait) && wait > 20 * 60_000 ? Math.min(30 * 60_000, wait / 2) : 60_000;
}
/** One line about the team's game today. */
export function teamLine(game: ScoreGame | undefined, teamName: string): string {
  if (!game) return `No ${callName(teamName)} game today.`;
  const { me, them } = sides(game, teamName), us = callName(me.name || teamName), foe = callName(them.name);
  if (game.state === "pre") return `${us} play the ${foe} ${gameTimeET(game.date)}.`;
  const line = `${me.score}-${them.score}`;
  const how = Number(me.score) > Number(them.score) ? game.state === "post" ? "won" : "lead" : Number(me.score) < Number(them.score) ? game.state === "post" ? "lost" : "trail" : "are level at";
  return `${us} ${how} ${line} ${how === "are level at" ? "with" : "against"} the ${foe}${game.detail ? ` · ${game.detail}` : ""}.`;
}
