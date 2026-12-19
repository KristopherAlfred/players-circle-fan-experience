// Live scores from the same public scores feed the website reads.
const FEEDS = { NFL: "football/nfl", NBA: "basketball/nba", NHL: "hockey/nhl", WNBA: "basketball/wnba", MLB: "baseball/mlb", CFB: "football/college-football", CBB: "basketball/mens-college-basketball", MLS: "soccer/usa.1" } as const;
export type League = keyof typeof FEEDS;
export type Side = { abbr: string; name: string; score: string; logo?: string; short?: string; color?: string };
export type Game = { id: string; eventId: string; league: League; state: string; detail: string; away: Side; home: Side; date?: string; venue?: string; note?: string };

const ORDER: Record<string, number> = { in: 0, pre: 1, post: 2 };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Feed = any;
const side = (c: Feed): Side => ({ abbr: c?.team?.abbreviation ?? "TBD", name: c?.team?.displayName ?? "", score: c?.score ?? "", logo: c?.team?.logo, short: c?.team?.location, color: c?.team?.color });

export function toGame(league: League, e: Feed): Game {
  const comp = e?.competitions?.[0];
  const c: Feed[] = comp?.competitors ?? [];
  return {
    id: `${league}-${e.id}`, eventId: String(e.id), league, state: e?.status?.type?.state ?? "pre", detail: e?.status?.type?.shortDetail ?? "",
    date: e?.date, venue: comp?.venue?.fullName, note: comp?.notes?.[0]?.headline,
    home: side(c.find((x) => x.homeAway === "home")), away: side(c.find((x) => x.homeAway === "away")),
  };
}
export const sortGames = (games: Game[]) => [...games].sort((a, b) => (ORDER[a.state] ?? 3) - (ORDER[b.state] ?? 3));

async function fetchScores(): Promise<Game[]> {
  let answered = 0;
  const extra = loadPlayoffGames();
  const all = await Promise.all((Object.keys(FEEDS) as League[]).map(async (league) => {
    try {
      const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/${FEEDS[league]}/scoreboard`);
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
