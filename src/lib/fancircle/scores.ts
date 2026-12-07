/** ESPN public scoreboard feeds; display-only, no FanCircle records are created. */
export const SCORE_FEEDS = { NFL: "football/nfl", NBA: "basketball/nba", NHL: "hockey/nhl", WNBA: "basketball/wnba", MLB: "baseball/mlb", CFB: "football/college-football", CBB: "basketball/mens-college-basketball", MLS: "soccer/usa.1" } as const;
export type ScoreLeague = keyof typeof SCORE_FEEDS;
export type ScoreSide = { abbr: string; name: string; score: string; logo?: string; color?: string };
export type ScoreGame = { id: string; eventId: string; league: ScoreLeague; state: string; detail: string; away: ScoreSide; home: ScoreSide };
const ORDER: Record<string, number> = { in: 0, post: 1, pre: 2 };

function side(c: any): ScoreSide { return { abbr: c?.team?.abbreviation ?? "—", name: c?.team?.displayName ?? "", score: c?.score ?? "", logo: c?.team?.logo, color: c?.team?.color }; }
function toGame(league: ScoreLeague, e: any): ScoreGame {
  const c = e.competitions?.[0]?.competitors ?? [];
  return { id: `${league}-${e.id}`, eventId: String(e.id), league, state: e.status?.type?.state ?? "pre", detail: e.status?.type?.shortDetail ?? "", home: side(c.find((x: any) => x.homeAway === "home")), away: side(c.find((x: any) => x.homeAway === "away")) };
}

export async function loadScores(): Promise<ScoreGame[]> {
  const all = await Promise.all((Object.keys(SCORE_FEEDS) as ScoreLeague[]).map(async league => {
    try {
      const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/${SCORE_FEEDS[league]}/scoreboard`);
      if (!r.ok) return [];
      const d = await r.json();
      return (d.events ?? []).map((e: any) => toGame(league, e));
    } catch { return []; }
  }));
  return all.flat().sort((a, b) => (ORDER[a.state] ?? 3) - (ORDER[b.state] ?? 3));
}

/** Where a game is played, as the scores feed reports it. */
export type GameVenue = { name: string; city: string; image?: string };
export type Highlight = { id: string; title: string; thumb?: string; video?: string; link?: string };
/** Home-team win chance (0–100) from the live win-probability feed, or the pregame projection. */
export function homeWinChance(d: any): number | null {
  const wp = d?.winprobability; const last = Array.isArray(wp) && wp.length ? wp[wp.length - 1] : null;
  if (last && typeof last.homeWinPercentage === "number") return Math.round(last.homeWinPercentage * 1000) / 10;
  const proj = Number.parseFloat(d?.predictor?.homeTeam?.gameProjection ?? "");
  return Number.isFinite(proj) ? Math.round(proj * 10) / 10 : null;
}

/** Finds today's game for a team by its display name. */
export function gameForTeam(games: ScoreGame[], teamName: string): ScoreGame | undefined {
  const n = teamName.toLowerCase();
  return games.find(g => g.home.name.toLowerCase() === n || g.away.name.toLowerCase() === n);
}

export async function loadGame(league: ScoreLeague, eventId: string, maxHighlights = 8): Promise<{ game: ScoreGame | null; highlights: Highlight[]; link: string; homeWin?: number | null; date?: string; venue?: GameVenue }> {
  const path = SCORE_FEEDS[league];
  const link = `https://www.espn.com/${path.split("/")[1] === "college-football" ? "college-football" : path.split("/")[1] === "mens-college-basketball" ? "mens-college-basketball" : path.split("/")[1] === "usa.1" ? "soccer" : path.split("/")[1]}/game/_/gameId/${eventId}`;
  const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/${path}/summary?event=${encodeURIComponent(eventId)}`);
  if (!r.ok) return { game: null, highlights: [], link };
  const d = await r.json();
  const comp = d.header?.competitions?.[0];
  const game = comp ? toGame(league, { id: eventId, competitions: [comp], status: comp.status }) : null;
  const highlights: Highlight[] = (d.videos ?? []).slice(0, maxHighlights).map((v: any) => ({ id: String(v.id), title: v.headline ?? "Highlight", thumb: v.thumbnail, video: v.links?.source?.HD?.href ?? v.links?.source?.href, link: v.links?.web?.href }));
  const v = d.gameInfo?.venue;
  const venue: GameVenue | undefined = v?.fullName ? { name: v.fullName, city: [v.address?.city, v.address?.state].filter(Boolean).join(", "), image: v.images?.[0]?.href } : undefined;
  return { game, highlights, link, homeWin: homeWinChance(d), date: comp?.date, venue };
}
