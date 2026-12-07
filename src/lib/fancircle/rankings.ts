// National rankings from the same public scores feed; a team absent from every poll has no ranking.
import { scheduleLeague, scheduleSource } from "./teamSchedule";
import { feedRank, SCORE_FEEDS, type ScoreLeague } from "./scores";

export type TeamRanking = { rank: number; label: string };
/** Polls in order of preference: playoff seed, then the playoff committee's ranking, then the AP Top 25. */
const POLLS: { type: string; label: string }[] = [
  { type: "tournament", label: "Playoff seed" },
  { type: "cfp", label: "Playoff ranking" },
  { type: "ap", label: "AP Top 25" },
];

/* eslint-disable @typescript-eslint/no-explicit-any */
/** Team id → its ranking in the most meaningful poll that lists it. */
export function pickRankings(data: any): Record<string, TeamRanking> {
  const out: Record<string, TeamRanking> = {};
  for (const poll of POLLS) {
    const found = (data?.rankings ?? []).find((r: any) => r?.type === poll.type);
    for (const row of found?.ranks ?? []) {
      const id = String(row?.team?.id ?? ""); const rank = feedRank(row?.current);
      if (id && rank && !out[id]) out[id] = { rank, label: poll.label };
    }
  }
  return out;
}

const RANKED: ScoreLeague[] = ["CFB", "CBB"];
const cache = new Map<ScoreLeague, Promise<Record<string, TeamRanking>>>();
/** This team's current ranking, or null when it is unranked or its league has no rankings. */
export async function loadTeamRanking(sourceUrl?: string): Promise<TeamRanking | null> {
  const league = scheduleLeague(sourceUrl); const id = scheduleSource(sourceUrl)?.id;
  if (!league || !id || !RANKED.includes(league)) return null;
  let all = cache.get(league);
  if (!all) {
    all = fetch(`https://site.api.espn.com/apis/site/v2/sports/${SCORE_FEEDS[league]}/rankings`).then(r => r.ok ? r.json() : null).then(pickRankings).catch(() => ({}));
    cache.set(league, all);
  }
  return (await all)[id] ?? null;
}
