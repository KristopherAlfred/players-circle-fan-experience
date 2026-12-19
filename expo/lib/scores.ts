// Live scores from the same public scores feed the website reads.
const FEEDS = { NFL: "football/nfl", NBA: "basketball/nba", NHL: "hockey/nhl", WNBA: "basketball/wnba", MLB: "baseball/mlb", CFB: "football/college-football", CBB: "basketball/mens-college-basketball", MLS: "soccer/usa.1" } as const;
export type League = keyof typeof FEEDS;
export type Side = { abbr: string; name: string; score: string; logo?: string };
export type Game = { id: string; league: League; state: string; detail: string; away: Side; home: Side; date?: string; venue?: string };

const ORDER: Record<string, number> = { in: 0, pre: 1, post: 2 };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Feed = any;
const side = (c: Feed): Side => ({ abbr: c?.team?.abbreviation ?? "TBD", name: c?.team?.displayName ?? "", score: c?.score ?? "", logo: c?.team?.logo });

export function toGame(league: League, e: Feed): Game {
  const comp = e?.competitions?.[0];
  const c: Feed[] = comp?.competitors ?? [];
  return {
    id: `${league}-${e.id}`, league, state: e?.status?.type?.state ?? "pre", detail: e?.status?.type?.shortDetail ?? "",
    date: e?.date, venue: comp?.venue?.fullName,
    home: side(c.find((x) => x.homeAway === "home")), away: side(c.find((x) => x.homeAway === "away")),
  };
}
export const sortGames = (games: Game[]) => [...games].sort((a, b) => (ORDER[a.state] ?? 3) - (ORDER[b.state] ?? 3));

/** Today's games in every league, live first. Throws only when no league answered. */
export async function loadScores(): Promise<Game[]> {
  let answered = 0;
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
  return sortGames(all.flat());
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
