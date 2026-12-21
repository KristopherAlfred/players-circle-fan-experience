import { type LiveState, liveState } from "./livePlay";

// Live scores from the same public scores feed the website reads.
const MAIN_FEEDS = { NFL: "football/nfl", NBA: "basketball/nba", NHL: "hockey/nhl", WNBA: "basketball/wnba", MLB: "baseball/mlb", CFB: "football/college-football", CBB: "basketball/mens-college-basketball", MLS: "soccer/usa.1" } as const;
/** Followed for live games only: they join today's scores, not the ticket search. */
const MORE_FEEDS = { WCBB: "basketball/womens-college-basketball", EPL: "soccer/eng.1", LALIGA: "soccer/esp.1", SERIEA: "soccer/ita.1", BUND: "soccer/ger.1", LIGUE1: "soccer/fra.1", LIGAMX: "soccer/mex.1", UCL: "soccer/uefa.champions", NWSL: "soccer/usa.nwsl" } as const;
const FEEDS = { ...MAIN_FEEDS, ...MORE_FEEDS } as const;
const MAIN_LEAGUES = Object.keys(MAIN_FEEDS) as (keyof typeof MAIN_FEEDS)[];
/** College basketball lists only ranked teams unless asked for every Division I game. */
const WIDE: Partial<Record<keyof typeof FEEDS, string>> = { CBB: "?groups=50&limit=300", WCBB: "?groups=50&limit=300" };
export type League = keyof typeof FEEDS;
export type Side = { abbr: string; name: string; score: string; logo?: string; short?: string; /** The team's own nickname ("Chiefs"), when the feed gives one. */ nick?: string; color?: string; /** A top-25 ranking, when the feed reports one. */ rank?: number };
export type Game = { id: string; eventId: string; league: League; state: string; detail: string; away: Side; home: Side; date?: string; venue?: string; note?: string };

const ORDER: Record<string, number> = { in: 0, pre: 1, post: 2 };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Feed = any;
/** A ranking the feed reports, or undefined: it marks unranked teams with 99 or 0. */
export function feedRank(value: unknown): number | undefined {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 && n <= 25 ? n : undefined;
}
const side = (c: Feed): Side => ({ rank: feedRank(c?.curatedRank?.current ?? c?.rank), abbr: c?.team?.abbreviation ?? "TBD", name: c?.team?.displayName ?? "", score: c?.score ?? "", logo: c?.team?.logo ?? c?.team?.logos?.[0]?.href, short: c?.team?.location, nick: c?.team?.name, color: c?.team?.color });

export function toGame(league: League, e: Feed): Game {
  const comp = e?.competitions?.[0];
  const c: Feed[] = comp?.competitors ?? [];
  return {
    id: `${league}-${e.id}`, eventId: String(e.id), league, state: e?.status?.type?.state ?? "pre", detail: e?.status?.type?.shortDetail ?? "",
    date: e?.date, venue: comp?.venue?.fullName, note: comp?.notes?.[0]?.headline ?? e?.gameNote,
    home: side(c.find((x) => x.homeAway === "home")), away: side(c.find((x) => x.homeAway === "away")),
  };
}
export const sortGames = (games: Game[]) => [...games].sort((a, b) => (ORDER[a.state] ?? 3) - (ORDER[b.state] ?? 3));

async function fetchScores(): Promise<Game[]> {
  let answered = 0;
  const extra = loadPlayoffGames();
  const all = await Promise.all((Object.keys(FEEDS) as League[]).map(async (league) => {
    try {
      const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/${FEEDS[league]}/scoreboard${WIDE[league] ?? ""}`);
      if (!r.ok) return [];
      answered += 1;
      const d = await r.json();
      return ((d.events ?? []) as Feed[]).map((e) => toGame(league, e));
    } catch {
      return [];
    }
  }));
  if (!answered) throw new Error("scores unavailable");
  const today = all.flat();
  // College Football Playoff games stay in the scores until three days after they finish, as on the website.
  const playoff = (await extra).filter((g) => !today.some((t) => t.id === g.id));
  return sortGames([...today, ...playoff]);
}

const KEEP_MS = 30_000;
let kept: { at: number; games: Game[] } | null = null;
let asking: Promise<Game[]> | null = null;
/**
 * Today's games in every league, live first. Throws only when no league answered.
 * Every screen shares one request, and an answer under half a minute old is reused; `fresh` (a pull to refresh) asks again.
 */
export function loadScores(fresh = false): Promise<Game[]> {
  if (!fresh && kept && Date.now() - kept.at < KEEP_MS) return Promise.resolve(kept.games);
  asking ??= fetchScores()
    .then((games) => {
      kept = { at: Date.now(), games };
      return games;
    })
    .finally(() => {
      asking = null;
    });
  return asking;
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
/** Playoff games worth a place in the scores: a known team on at least one side, and not finished more than three days ago. */
export const tickerPlayoffGames = (games: Game[], now = Date.now()) =>
  games.filter((g) => playoffRound(g.note) && !(g.home.abbr === "TBD" && g.away.abbr === "TBD") && !(g.state === "post" && g.date && now - Date.parse(g.date) > 3 * 86400_000));
async function loadPlayoffGames(): Promise<Game[]> {
  try {
    const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/${FEEDS.CFB}/scoreboard?seasontype=3`);
    if (!r.ok) return [];
    const d = await r.json();
    return tickerPlayoffGames(((d.events ?? []) as Feed[]).map((e) => toGame("CFB", e)));
  } catch {
    return [];
  }
}
/** Kickoff as the website words it: "Thu, Dec 31 • 3:00 PM ET". */
export function gameTimeET(date?: string): string {
  if (!date) return "Time to be announced";
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return "Time to be announced";
  const day = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "America/New_York" }).format(d);
  const time = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: "America/New_York" }).format(d);
  return `${day} • ${time} ET`;
}

/** Tickets are bought on SeatGeek; the app never charges. */
export const seatGeekUrl = (home: string, away: string) => `https://seatgeek.com/search?search=${encodeURIComponent(`${home} ${away}`.trim())}`;

export function searchGames(games: Game[], text: string): Game[] {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return games;
  return games.filter((g) => {
    const hay = [g.home.name, g.away.name, g.home.abbr, g.away.abbr, g.league, g.venue ?? ""].join(" ").toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}

const college = (league: League) => league === "CFB" || league === "CBB";
/** A team as the website shortens it: a college by its school, a pro team by its nickname. */
export function sideLabel(side: Side, league: League): string {
  if (college(league) && side.short) return side.short;
  if (side.nick) return side.nick;
  if (side.short && side.name.toLowerCase().startsWith(`${side.short.toLowerCase()} `)) return side.name.slice(side.short.length + 1);
  return side.name.trim().split(/\s+/).pop() || side.name;
}
/** "Chiefs vs Broncos": the home team first, as on the website. */
export const matchupTitle = (game: Game) => `${sideLabel(game.home, game.league)} vs ${sideLabel(game.away, game.league)}`;

/** Live Now row: games in progress, or every game today with `all` or when nothing is live. */
export function liveNow(games: Game[], all = false): Game[] {
  const live = games.filter((g) => g.state === "in");
  return all || !live.length ? games : live;
}

/** Home's live fields: every game in progress, the fan's own teams first, then the scores feed's order. */
export function liveFirst(games: Game[], mine: (game: Game) => boolean): Game[] {
  const live = games.filter((g) => g.state === "in");
  return [...live.filter(mine), ...live.filter((g) => !mine(g))];
}

/** League marks shown on the score cards. */
export const LEAGUE_MARK: Partial<Record<League, string>> = { NFL: "nfl", NBA: "nba", NHL: "nhl", WNBA: "wnba", MLB: "mlb", MLS: "mls" };
export const leagueMark = (league: League) => (LEAGUE_MARK[league] ? `https://a.espncdn.com/i/teamlogos/leagues/500/${LEAGUE_MARK[league]}.png` : undefined);

/** Games still to be played with both teams known, soonest first. */
export function upcomingTicketGames(games: Game[]): Game[] {
  const time = (g: Game) => (g.date ? Date.parse(g.date) : Number.MAX_SAFE_INTEGER);
  return games.filter((g) => g.state === "pre" && g.home.abbr !== "TBD" && g.away.abbr !== "TBD" && g.home.name && g.away.name).sort((a, b) => time(a) - time(b));
}
/** The NCAA browsing tile covers college football and basketball, never a pro league. */
export const ticketSportMatches = (league: League, sport: string) => sport === "All" || (sport === "NCAA" ? college(league) : league === sport);
/** A sport has ticket games only when the scores feed carries it; UFC, F1 and Tennis say "not connected" instead of showing invented events. */
export const ticketSportConnected = (sport: string) => sport === "All" || sport === "NCAA" || sport in FEEDS;

/** How many days ahead the ticket search looks. */
export const TICKET_SEARCH_DAYS = 7;
export function ticketSearchDays(now: number, days = TICKET_SEARCH_DAYS): string[] {
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" });
  return Array.from({ length: days }, (_, i) => day.format(new Date(now + i * 86400_000)).replace(/\D/g, ""));
}
/** One list from several feed reads, each game once. */
export function mergeGames(...lists: Game[][]): Game[] {
  const seen = new Map<string, Game>();
  for (const g of lists.flat()) if (!seen.has(g.id)) seen.set(g.id, g);
  return [...seen.values()];
}
const SPORT_WORDS: Record<League, string> = { NFL: "nfl football", NBA: "nba basketball", NHL: "nhl hockey", WNBA: "wnba basketball", MLB: "mlb baseball", CFB: "ncaa college football cfb", CBB: "ncaa college basketball cbb", MLS: "mls soccer", WCBB: "ncaa women's college basketball wcbb", EPL: "premier league soccer epl", LALIGA: "la liga soccer", SERIEA: "serie a soccer", BUND: "bundesliga soccer", LIGUE1: "ligue 1 soccer", LIGAMX: "liga mx soccer", UCL: "champions league soccer ucl", NWSL: "nwsl soccer" };
/** Upcoming games matching every word typed: team, city, venue, sport, playoff round or date ("sat", "dec 19"). Soonest first. */
export function searchTicketGames(games: Game[], text: string): Game[] {
  const words = text.toLowerCase().split(/[^a-z0-9&'.]+/).filter(Boolean);
  if (!words.length) return [];
  return upcomingTicketGames(games).filter((g) => {
    const hay = ` ${[g.home.name, g.home.abbr, g.home.short, g.away.name, g.away.abbr, g.away.short, SPORT_WORDS[g.league], g.venue, g.note, gameTimeET(g.date)].filter(Boolean).join(" ").toLowerCase().replace(/[,•]/g, " ").replace(/\s+/g, " ")}`;
    return words.every((w) => hay.includes(` ${w}`));
  });
}
let week: { at: number; key: string; games: Promise<Game[]> } | null = null;
/** Every league's games on the given days, read once and kept five minutes. Used only once a fan starts a ticket search. */
export function loadUpcomingGames(days: string[]): Promise<Game[]> {
  const key = days.join();
  if (week && week.key === key && Date.now() - week.at < 300_000) return week.games;
  const games = Promise.all(MAIN_LEAGUES.flatMap((league) => days.map(async (day) => {
    try {
      const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/${FEEDS[league]}/scoreboard?dates=${day}`);
      return r.ok ? (((await r.json()).events ?? []) as Feed[]).map((e) => toGame(league, e)) : [];
    } catch {
      return [];
    }
  }))).then((all) => all.flat());
  week = { at: Date.now(), key, games };
  return games;
}

/** True for a league the scores feed carries. */
export const isLeague = (value: string): value is League => value in FEEDS;
export type GameVenue = { name: string; city: string; image?: string };
export type Highlight = { id: string; title: string; thumb?: string; video?: string; link?: string };
export type GameDetail = { game: Game | null; highlights: Highlight[]; link: string; homeWin: number | null; date?: string; venue?: GameVenue };

/** Home-team win chance (0-100) from the live feed, or the pregame projection; null when the feed gives neither. Never invented. */
export function homeWinChance(d: Feed): number | null {
  const wp = d?.winprobability;
  const last = Array.isArray(wp) && wp.length ? wp[wp.length - 1] : null;
  if (last && typeof last.homeWinPercentage === "number") return Math.round(last.homeWinPercentage * 1000) / 10;
  const proj = Number.parseFloat(d?.predictor?.homeTeam?.gameProjection ?? "");
  return Number.isFinite(proj) ? Math.round(proj * 10) / 10 : null;
}
/** The visiting team's share of the same chance. */
export const awayWinChance = (homeWin: number) => Math.round((100 - homeWin) * 10) / 10;
/** The full coverage page for a game. */
export function gameLink(league: League, eventId: string): string {
  const sport = FEEDS[league].split("/")[1];
  return `https://www.espn.com/${sport === "usa.1" ? "soccer" : sport}/game/_/gameId/${eventId}`;
}
/** One game's page: score, win chance, highlights and where it is played, as the website's game page reads them. */
export async function loadGame(league: League, eventId: string, maxHighlights = 30): Promise<GameDetail> {
  const link = gameLink(league, eventId);
  const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/${FEEDS[league]}/summary?event=${encodeURIComponent(eventId)}`);
  if (!r.ok) return { game: null, highlights: [], link, homeWin: null };
  const d: Feed = await r.json();
  const comp = d.header?.competitions?.[0];
  const game = comp ? toGame(league, { id: eventId, competitions: [comp], status: comp.status, date: comp.date, gameNote: d.header?.gameNote }) : null;
  const highlights: Highlight[] = ((d.videos ?? []) as Feed[]).slice(0, maxHighlights).map((v) => ({ id: String(v.id), title: v.headline ?? "Highlight", thumb: v.thumbnail, video: v.links?.source?.HD?.href ?? v.links?.source?.href, link: v.links?.web?.href }));
  const v = d.gameInfo?.venue;
  const venue: GameVenue | undefined = v?.fullName ? { name: v.fullName, city: [v.address?.city, v.address?.state].filter(Boolean).join(", "), image: v.images?.[0]?.href } : undefined;
  return { game, highlights, link, homeWin: homeWinChance(d), date: comp?.date, venue };
}

/** The play-by-play of one game, as the live field draws it; null when the feed has none. */
export async function loadLive(league: League, eventId: string): Promise<LiveState | null> {
  const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/${FEEDS[league]}/summary?event=${encodeURIComponent(eventId)}`);
  if (!r.ok) return null;
  return liveState(league, await r.json());
}
