import { type LiveState, liveState } from "./livePlay";
/** ESPN public scoreboard feeds; display-only, no FanCircle records are created. */
const MAIN_FEEDS = { NFL: "football/nfl", NBA: "basketball/nba", NHL: "hockey/nhl", WNBA: "basketball/wnba", MLB: "baseball/mlb", CFB: "football/college-football", CBB: "basketball/mens-college-basketball", MLS: "soccer/usa.1" } as const;
/** Followed for live games only: they join today's scores, not the feed, ticket search or the welcome questions. */
const MORE_FEEDS = { WCBB: "basketball/womens-college-basketball", EPL: "soccer/eng.1", LALIGA: "soccer/esp.1", SERIEA: "soccer/ita.1", BUND: "soccer/ger.1", LIGUE1: "soccer/fra.1", LIGAMX: "soccer/mex.1", UCL: "soccer/uefa.champions", NWSL: "soccer/usa.nwsl" } as const;
export const SCORE_FEEDS = { ...MAIN_FEEDS, ...MORE_FEEDS } as const;
/** The leagues the fan's feed, ticket search and interests are built from. */
export const MAIN_LEAGUES = Object.keys(MAIN_FEEDS) as (keyof typeof MAIN_FEEDS)[];
/** College basketball lists only ranked teams unless asked for every Division I game. */
const WIDE: Partial<Record<keyof typeof SCORE_FEEDS, string>> = { CBB: "?groups=50&limit=300", WCBB: "?groups=50&limit=300" };
export type ScoreLeague = keyof typeof SCORE_FEEDS;
/** `rank` is the team's national ranking or playoff seed as the scores feed reports it; absent when unranked. */
export type ScoreSide = { abbr: string; name: string; score: string; logo?: string; color?: string; rank?: number; short?: string };
export type ScoreGame = { id: string; eventId: string; league: ScoreLeague; state: string; detail: string; away: ScoreSide; home: ScoreSide; date?: string; note?: string; venue?: string; city?: string };
const ORDER: Record<string, number> = { in: 0, post: 1, pre: 2 };

/** A ranking the feed reports, or undefined: it marks unranked teams with 99 or 0. */
export function feedRank(value: unknown): number | undefined {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 && n <= 25 ? n : undefined;
}
/** Short playoff round for a game note such as "College Football Playoff Quarterfinal at the … Bowl"; null for any other game. */
export function playoffRound(note?: string): string | null {
  if (!note || !/college football playoff/i.test(note)) return null;
  if (/first round/i.test(note)) return "First Round";
  if (/quarterfinal/i.test(note)) return "Quarterfinal";
  if (/semifinal/i.test(note)) return "Semifinal";
  if (/championship/i.test(note)) return "National Championship";
  return "Playoff";
}
function side(c: any): ScoreSide { const rank = feedRank(c?.curatedRank?.current ?? c?.rank); return { ...(rank ? { rank } : {}), ...(c?.team?.location ? { short: String(c.team.location) } : {}), abbr: c?.team?.abbreviation ?? "—", name: c?.team?.displayName ?? "", score: c?.score ?? "", logo: c?.team?.logo ?? c?.team?.logos?.[0]?.href, color: c?.team?.color }; }
export function toGame(league: ScoreLeague, e: any): ScoreGame {
  const c = e.competitions?.[0]?.competitors ?? [], v = e.competitions?.[0]?.venue;
  return { ...(v?.fullName ? { venue: String(v.fullName) } : {}), ...(v?.address?.city ? { city: [v.address.city, v.address.state].filter(Boolean).join(", ") } : {}), id: `${league}-${e.id}`, eventId: String(e.id), league, state: e.status?.type?.state ?? "pre", detail: e.status?.type?.shortDetail ?? "", date: e.date ?? e.competitions?.[0]?.date, note: e.competitions?.[0]?.notes?.[0]?.headline ?? e.gameNote, home: side(c.find((x: any) => x.homeAway === "home")), away: side(c.find((x: any) => x.homeAway === "away")) };
}

/** Every College Football Playoff game of the current season, in date order; matchups not decided yet come back as TBD. */
let playoffCache: { at: number; games: Promise<ScoreGame[]> } | null = null;
export function loadPlayoffGames(): Promise<ScoreGame[]> {
  if (playoffCache && Date.now() - playoffCache.at < 60_000) return playoffCache.games;
  const games = fetch(`https://site.api.espn.com/apis/site/v2/sports/${SCORE_FEEDS.CFB}/scoreboard?seasontype=3`)
    .then(r => r.ok ? r.json() : { events: [] })
    .then(d => (d.events ?? []).map((e: any) => toGame("CFB", e)).filter((g: ScoreGame) => playoffRound(g.note)).sort((a: ScoreGame, b: ScoreGame) => (a.date ?? "").localeCompare(b.date ?? "")))
    .catch(() => []);
  playoffCache = { at: Date.now(), games };
  return games;
}
/** Playoff games worth a place in the scores: a known team on at least one side, and not finished more than three days ago. */
export function tickerPlayoffGames(games: ScoreGame[], now = Date.now()): ScoreGame[] {
  return games.filter(g => (g.home.name || g.away.name) && !(g.home.abbr === "TBD" && g.away.abbr === "TBD") && !(g.state === "post" && g.date && now - Date.parse(g.date) > 3 * 86400_000));
}

export async function loadScores(): Promise<ScoreGame[]> {
  const all = await Promise.all((Object.keys(SCORE_FEEDS) as ScoreLeague[]).map(async league => {
    try {
      const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/${SCORE_FEEDS[league]}/scoreboard${WIDE[league] ?? ""}`);
      if (!r.ok) return [];
      const d = await r.json();
      return (d.events ?? []).map((e: any) => toGame(league, e));
    } catch { return []; }
  }));
  const today = all.flat();
  const playoff = tickerPlayoffGames(await loadPlayoffGames()).filter(g => !today.some(t => t.id === g.id));
  return [...today, ...playoff].sort((a, b) => (ORDER[a.state] ?? 3) - (ORDER[b.state] ?? 3));
}

/** Today's games in one league: a single request, for following one team without reading every league. */
export async function loadLeagueScores(league: ScoreLeague): Promise<ScoreGame[]> {
  const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/${SCORE_FEEDS[league]}/scoreboard${WIDE[league] ?? ""}`);
  if (!r.ok) throw new Error("scores unavailable");
  return ((await r.json()).events ?? []).map((e: any) => toGame(league, e));
}

/** Games on the given days (`YYYYMMDD`), every league, one day per request because the feed rejects date ranges. Kept for five minutes. */
let upcomingCache: { at: number; key: string; games: Promise<ScoreGame[]> } | null = null;
export function loadUpcomingGames(days: string[]): Promise<ScoreGame[]> {
  const key = days.join();
  if (upcomingCache && upcomingCache.key === key && Date.now() - upcomingCache.at < 300_000) return upcomingCache.games;
  const games = Promise.all(MAIN_LEAGUES.flatMap(league => days.map(async day => {
    try {
      const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/${SCORE_FEEDS[league]}/scoreboard?dates=${day}`);
      return r.ok ? ((await r.json()).events ?? []).map((e: any) => toGame(league, e)) as ScoreGame[] : [];
    } catch { return []; }
  }))).then(all => all.flat());
  upcomingCache = { at: Date.now(), key, games };
  return games;
}

/** Where a game is played, as the scores feed reports it. */
export type GameVenue = { name: string; city: string; image?: string };
/** `tall` is the same clip framed upright for phones (a stream not every browser plays); `video` always works. */
export type Highlight = { id: string; title: string; thumb?: string; video?: string; tall?: string; link?: string };
/** The clips attached to a game or news video. */
export function gameClips(d: any, max = 8): Highlight[] {
  return (d?.videos ?? []).slice(0, max).map((v: any) => {
    const clip: Highlight = { id: String(v.id), title: v.headline ?? "Highlight", thumb: v.thumbnail, video: v.links?.source?.HD?.href ?? v.links?.source?.href, link: v.links?.web?.href };
    const tall = v.links?.source?.HLS?.["9x16"]?.href; if (tall) clip.tall = tall;
    return clip;
  });
}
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
  const game = comp ? toGame(league, { id: eventId, competitions: [comp], status: comp.status, date: comp.date, gameNote: d.header?.gameNote }) : null;
  const highlights = gameClips(d, maxHighlights);
  const v = d.gameInfo?.venue;
  const venue: GameVenue | undefined = v?.fullName ? { name: v.fullName, city: [v.address?.city, v.address?.state].filter(Boolean).join(", "), image: v.images?.[0]?.href } : undefined;
  return { game, highlights, link, homeWin: homeWinChance(d), date: comp?.date, venue };
}

/** The play-by-play of one game, as the live field draws it; null when the feed has none. */
export async function loadLive(league: ScoreLeague, eventId: string): Promise<LiveState | null> {
  const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/${SCORE_FEEDS[league]}/summary?event=${encodeURIComponent(eventId)}`);
  if (!r.ok) return null;
  return liveState(league, await r.json());
}
