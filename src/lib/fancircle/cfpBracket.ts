// College Football Playoff bracket, read from the same public scores feed as the ticker.
// The season rolls over automatically each August, so every year shows its own bracket.
export const CFP_ROUNDS = ["First Round", "Quarterfinal", "Semifinal", "National Championship"] as const;
export type CfpRound = (typeof CFP_ROUNDS)[number];
export type CfpTeam = { name: string; abbr: string; logo?: string; seed?: string; score?: string; winner: boolean };
export type CfpGame = { id: string; round: CfpRound; bowl: string; date: string; state: string; detail: string; home: CfpTeam; away: CfpTeam };

export function cfpSeasonYear(now: Date): number {
  return now.getMonth() >= 7 ? now.getFullYear() : now.getFullYear() - 1;
}

export function cfpRound(headline: string): CfpRound | null {
  const h = headline.toLowerCase();
  if (!h.includes("playoff") && !h.includes("national championship")) return null;
  if (h.includes("national championship")) return "National Championship";
  if (h.includes("semifinal")) return "Semifinal";
  if (h.includes("quarterfinal")) return "Quarterfinal";
  if (h.includes("first round")) return "First Round";
  return null;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
function team(c: any): CfpTeam {
  const t: CfpTeam = { name: c?.team?.shortDisplayName ?? c?.team?.displayName ?? "TBD", abbr: c?.team?.abbreviation ?? "TBD", winner: Boolean(c?.winner) };
  if (c?.team?.logo) t.logo = c.team.logo;
  const seed = c?.curatedRank?.current;
  if (seed && seed < 99) t.seed = String(seed);
  if (c?.score !== undefined && c?.score !== "") t.score = String(c.score);
  return t;
}

export function parseCfpGames(data: any): CfpGame[] {
  const out: CfpGame[] = [];
  for (const e of data?.events ?? []) {
    const comp = e?.competitions?.[0];
    const headline: string = comp?.notes?.[0]?.headline ?? "";
    const round = cfpRound(headline);
    if (!round || !comp) continue;
    const cs = comp.competitors ?? [];
    const home = cs.find((c: any) => c.homeAway === "home") ?? cs[0];
    const away = cs.find((c: any) => c.homeAway === "away") ?? cs[1];
    const bowl = headline.split(" - ").slice(1).join(" - ") || headline;
    out.push({ id: String(e.id), round, bowl, date: e.date, state: comp.status?.type?.state ?? "pre", detail: comp.status?.type?.shortDetail ?? "", home: team(home), away: team(away) });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

export async function loadCfpBracket(now = new Date()): Promise<{ season: number; games: CfpGame[] }> {
  const season = cfpSeasonYear(now);
  const url = `https://site.api.espn.com/apis/site/v2/sports/football/college-football/scoreboard?seasontype=3&groups=80&limit=100&dates=${season}1201-${season + 1}0131`;
  const r = await fetch(url);
  if (!r.ok) throw new Error("bracket unavailable");
  return { season, games: parseCfpGames(await r.json()) };
}
