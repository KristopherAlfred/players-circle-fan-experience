// Upcoming/recent schedule for a team, read from the same public scores feed, keyed off the team's verified source URL.
import { feedRank, SCORE_FEEDS, type ScoreLeague } from "./scores";

export type ScheduleGame = { id: string; date: string; opponent: string; opponentLogo?: string; home: boolean; state: string; result?: string; note?: string; rank?: number; opponentRank?: number };

const PATHS: Record<string, string> = { nfl: "football/nfl", nba: "basketball/nba", wnba: "basketball/wnba", mlb: "baseball/mlb", nhl: "hockey/nhl", "college-football": "football/college-football", "mens-college-basketball": "basketball/mens-college-basketball", soccer: "soccer/usa.1" };

export function scheduleSource(sourceUrl?: string): { path: string; id: string } | null {
  const m = sourceUrl?.match(/espn\.com\/([^/]+)\/(?:team|club)\/_\/(?:name|id)\/([^/]+)/);
  const path = m?.[1] ? PATHS[m[1]] : undefined;
  return path && m?.[2] ? { path, id: m[2] } : null;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export function parseSchedule(data: any, teamId: string): ScheduleGame[] {
  return (data?.events ?? []).map((e: any) => {
    const comp = e?.competitions?.[0];
    const cs: any[] = comp?.competitors ?? [];
    const me = cs.find(c => String(c?.team?.id) === teamId || c?.team?.abbreviation?.toLowerCase() === teamId.toLowerCase()) ?? cs[0];
    const opp = cs.find(c => c !== me);
    const state = comp?.status?.type?.state ?? "pre";
    const score = (c: any) => c?.score?.displayValue ?? c?.score ?? "";
    const g: ScheduleGame = { id: String(e.id), date: e.date, opponent: opp?.team?.shortDisplayName ?? opp?.team?.displayName ?? "TBD", home: me?.homeAway === "home", state };
    const logo = opp?.team?.logos?.[0]?.href ?? opp?.team?.logo;
    if (logo) g.opponentLogo = logo;
    const note = comp?.notes?.[0]?.headline; if (note) g.note = note;
    const rank = feedRank(me?.curatedRank?.current); if (rank) g.rank = rank;
    const oppRank = feedRank(opp?.curatedRank?.current); if (oppRank) g.opponentRank = oppRank;
    if (state === "post") g.result = `${me?.winner ? "W" : "L"} ${score(me)}-${score(opp)}`;
    return g;
  });
}

export async function loadTeamSchedule(sourceUrl?: string): Promise<ScheduleGame[]> {
  const src = scheduleSource(sourceUrl);
  if (!src) return [];
  // Without a season type, college football answers with only the postseason once bowls are set.
  const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/${src.path}/teams/${src.id}/schedule${src.path === SCORE_FEEDS.CFB ? "?seasontype=2" : ""}`);
  if (!r.ok) throw new Error("schedule unavailable");
  const games = parseSchedule(await r.json(), src.id);
  // College football lists bowls and playoff games as a separate postseason schedule.
  if (src.path !== SCORE_FEEDS.CFB) return games;
  const post = await fetch(`https://site.api.espn.com/apis/site/v2/sports/${src.path}/teams/${src.id}/schedule?seasontype=3`).then(p => p.ok ? p.json() : null).catch(() => null);
  return mergeSchedules(games, post ? parseSchedule(post, src.id) : []);
}

/** Regular season plus postseason, one row per game. */
export function mergeSchedules(regular: ScheduleGame[], postseason: ScheduleGame[]): ScheduleGame[] {
  return [...regular, ...postseason.filter(p => !regular.some(g => g.id === p.id))];
}

/** Scores-feed league key for a team, used to open a past game's highlights page. */
export function scheduleLeague(sourceUrl?: string): ScoreLeague | null {
  const src = scheduleSource(sourceUrl);
  return src ? (Object.keys(SCORE_FEEDS) as ScoreLeague[]).find(k => SCORE_FEEDS[k] === src.path) ?? null : null;
}

/** Most recent finished game, if any. */
export function latestFinal(games: ScheduleGame[]): ScheduleGame | undefined {
  return [...games].filter(g => g.state === "post").sort((a, b) => a.date.localeCompare(b.date)).pop();
}

/** Next few upcoming games, preceded by the most recent results. */
export function scheduleWindow(games: ScheduleGame[], now = Date.now(), upcoming = 5, past = 4): ScheduleGame[] {
  const sorted = [...games].sort((a, b) => a.date.localeCompare(b.date));
  const next = sorted.filter(g => g.state !== "post" && Date.parse(g.date) >= now - 6 * 3600_000).slice(0, upcoming);
  const last = sorted.filter(g => g.state === "post").slice(-past);
  return [...last, ...next];
}

/** This team's chance to win (0–100, whole number) from the home side's projection; null when there is no projection. */
export function teamWinChance(homeWin: number | null | undefined, home: boolean): number | null {
  if (typeof homeWin !== "number" || !Number.isFinite(homeWin) || homeWin < 0 || homeWin > 100) return null;
  return Math.round(home ? homeWin : 100 - homeWin);
}
