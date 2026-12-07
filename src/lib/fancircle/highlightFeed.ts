// Standout highlights from recently finished games in one league, read from the same public scores feed. Display-only; nothing is stored.
import { loadGame, SCORE_FEEDS, type Highlight, type ScoreLeague } from "./scores";

export type LeagueHighlight = { gameId: string; league: ScoreLeague; date: string; teamName: string; teamAbbr: string; teamLogo?: string; opponent: string; home: boolean; result: string; highlight: Highlight };
type FinishedGame = Omit<LeagueHighlight, "highlight">;

const ymd = (d: Date) => d.toISOString().slice(0, 10).replace(/-/g, "");

/* eslint-disable @typescript-eslint/no-explicit-any */
/** Finished games, newest first, each told from the winner's side (home side on a tie). */
export function finishedGames(data: any, league: ScoreLeague): FinishedGame[] {
  const out: FinishedGame[] = [];
  for (const e of data?.events ?? []) {
    const comp = e?.competitions?.[0];
    if ((comp?.status?.type?.state ?? e?.status?.type?.state) !== "post") continue;
    const cs: any[] = comp?.competitors ?? [];
    const me = cs.find(c => c?.winner) ?? cs.find(c => c?.homeAway === "home") ?? cs[0];
    const opp = cs.find(c => c !== me);
    if (!me?.team?.displayName || !opp) continue;
    const g: FinishedGame = { gameId: String(e.id), league, date: String(e.date ?? ""), teamName: me.team.displayName, teamAbbr: me.team.abbreviation ?? "", opponent: opp.team?.shortDisplayName ?? opp.team?.displayName ?? "TBD", home: me.homeAway === "home", result: `${me.winner ? "W" : opp.winner ? "L" : "T"} ${me.score ?? ""}-${opp.score ?? ""}` };
    if (me.team.logo) g.teamLogo = me.team.logo;
    out.push(g);
  }
  return out.sort((a, b) => b.date.localeCompare(a.date));
}

export async function loadLeagueHighlights(league: ScoreLeague, max = 14, days = 14, now = new Date()): Promise<LeagueHighlight[]> {
  const from = new Date(now.getTime() - days * 86400_000);
  const groups = league === "CFB" ? "&groups=80" : "";
  const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/${SCORE_FEEDS[league]}/scoreboard?dates=${ymd(from)}-${ymd(now)}&limit=100${groups}`);
  if (!r.ok) return [];
  const games = finishedGames(await r.json(), league).slice(0, max);
  const found = await Promise.all(games.map(async g => {
    try { const highlight = (await loadGame(league, g.gameId)).highlights.find(h => h.video || h.link); return highlight ? { ...g, highlight } : null; } catch { return null; }
  }));
  return found.filter((x): x is LeagueHighlight => x !== null);
}
