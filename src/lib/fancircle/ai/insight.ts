// Standings, news, injuries, past days and game stats, read from the same public feed as the scores. Code, not web search:
// every fact here is one the feed reports, and a league or team it has nothing for comes back empty.
/* eslint-disable @typescript-eslint/no-explicit-any */
import { homeWinChance, MAIN_LEAGUES, SCORE_FEEDS, toGame, type ScoreGame, type ScoreLeague } from "../scores";
import { scheduleSource } from "../teamSchedule";
import type { TeamProfile } from "../teamCatalog";

export type StandingRow = { place: number; team: string; abbr: string; logo?: string; record: string; behind?: string; streak?: string; lastTen?: string; home?: string; road?: string };
export type StandingGroup = { name: string; rows: StandingRow[] };
export type Story = { title: string; summary: string; at: string; url: string };
export type Injury = { player: string; status: string; note: string; at: string };
export type GameLeader = { team: string; what: string; player: string; line: string };
export type GameFacts = { title: string; home: string; away: string; date?: string; venue?: string; city?: string; state: string; detail: string; score: string; periods: string[]; leaders: GameLeader[]; recap?: string; series?: string; homeWin?: number };

const FEED = "https://site.api.espn.com/apis", cache = new Map<string, { at: number; data: Promise<any> }>();
/** One answer per address for `ms`; a failed read is not kept. */
function read(path: string, ms = 300_000): Promise<any> {
  const hit = cache.get(path); if (hit && Date.now() - hit.at < ms) return hit.data;
  const data = fetch(`${FEED}/${path}`, { signal: AbortSignal.timeout(12_000) }).then(r => { if (!r.ok) throw new Error("The sports feed isn't answering right now."); return r.json(); });
  cache.set(path, { at: Date.now(), data }); data.catch(() => { if (cache.get(path)?.data === data) cache.delete(path); }); if (cache.size > 160) cache.delete(cache.keys().next().value!);
  return data;
}
export const forgetFeed = () => cache.clear();

export function parseStandings(d: any): StandingGroup[] {
  const groups: any[] = (d?.children ?? (d?.standings ? [d] : [])).flatMap((c: any) => c?.standings ? [c] : c?.children ?? []);
  return groups.map(g => {
    const rows = ((g.standings?.entries ?? []) as any[]).map(e => {
      const stat = (type: string) => { const v = (e.stats ?? []).find((s: any) => s.type === type)?.displayValue; return typeof v === "string" && v ? v : undefined; };
      const order = Number(stat("rank") ?? stat("playoffseed")), win = Number.parseFloat(stat("winpercent") ?? stat("leaguewinpercent") ?? "0"), logo = e.team?.logos?.[0]?.href;
      const more = { behind: stat("gamesbehind"), streak: stat("streak"), lastTen: stat("lasttengames"), home: stat("home"), road: stat("road") };
      return { order: order > 0 ? order : 999, win: Number.isFinite(win) ? win : 0, row: { place: 0, team: String(e.team?.displayName ?? ""), abbr: String(e.team?.abbreviation ?? ""), ...(logo ? { logo } : {}), record: stat("total") ?? [stat("wins"), stat("losses")].filter(Boolean).join("-"), ...Object.fromEntries(Object.entries(more).filter(([, v]) => v && v !== "-")) } as StandingRow };
    }).filter(x => x.row.team).sort((a, b) => a.order - b.order || b.win - a.win);
    return { name: String(g.name ?? d?.name ?? ""), rows: rows.map((x, i) => ({ ...x.row, place: i + 1 })) };
  }).filter(g => g.rows.length);
}
export const loadStandings = async (league: ScoreLeague): Promise<StandingGroup[]> => parseStandings(await read(`v2/sports/${SCORE_FEEDS[league]}/standings`));

/** Written stories only, newest and most about this team first; a league-wide list that merely tags the team goes last. */
export function parseNews(d: any, team = false): Story[] {
  return ((d?.articles ?? []) as any[]).filter(a => a?.type !== "Media" && a?.headline && /^https:\/\/www\.espn\./.test(a?.links?.web?.href ?? ""))
    .map((a, i) => ({ i, wide: team && (a.categories ?? []).filter((c: any) => c?.type === "team").length > 4 ? 1 : 0, story: { title: String(a.headline), summary: String(a.description ?? "").slice(0, 300), at: String(a.published ?? ""), url: String(a.links.web.href) } }))
    .sort((a, b) => a.wide - b.wide || a.i - b.i).slice(0, 6).map(x => x.story);
}
export async function loadNews(league: ScoreLeague, team?: TeamProfile | null): Promise<Story[]> {
  const src = team ? scheduleSource(team.sourceUrl) : null;
  return parseNews(await read(`site/v2/sports/${src?.path ?? SCORE_FEEDS[league]}/news?limit=25${src ? `&team=${encodeURIComponent(src.id)}` : ""}`), !!src);
}

export function parseInjuries(d: any, team: string): Injury[] {
  const mine = ((d?.injuries ?? []) as any[]).find(t => String(t?.displayName ?? "").toLowerCase() === team.toLowerCase());
  return ((mine?.injuries ?? []) as any[]).filter(i => i?.athlete?.displayName).map(i => ({ player: String(i.athlete.displayName), status: String(i.status ?? ""), note: String(i.shortComment ?? "").slice(0, 260), at: String(i.date ?? "") })).slice(0, 14);
}
/** Null where the league has no injury report in the feed, which is different from a healthy team. */
export async function loadInjuries(league: ScoreLeague, team: string): Promise<Injury[] | null> { const d = await read(`site/v2/sports/${SCORE_FEEDS[league]}/injuries`); return d?.injuries?.length ? parseInjuries(d, team) : null; }

export function parseGame(d: any): GameFacts | null {
  const c = d?.header?.competitions?.[0], sides = (c?.competitors ?? []) as any[], home = sides.find(x => x.homeAway === "home"), away = sides.find(x => x.homeAway === "away"); if (!home || !away) return null;
  const name = (x: any) => String(x.team?.displayName ?? ""), state = String(c.status?.type?.state ?? "pre"), win = state === "in" ? homeWinChance(d) : null, recap = state === "post" ? d.article?.description : undefined, series = d.seasonseries?.[0]?.summary;
  const v = d.gameInfo?.venue, city = [v?.address?.city, v?.address?.state].filter(Boolean).join(", ");
  return { title: `${name(away)} at ${name(home)}`, home: name(home), away: name(away), ...(c.date ? { date: String(c.date) } : {}), ...(v?.fullName ? { venue: String(v.fullName) } : {}), ...(city ? { city } : {}), state, detail: String(c.status?.type?.shortDetail ?? ""), score: state === "pre" ? "" : `${name(home)} ${home.score}, ${name(away)} ${away.score}`,
    periods: state === "pre" ? [] : [home, away].filter(x => x.linescores?.length).map(x => `${name(x)}: ${x.linescores.map((l: any) => l.displayValue).join(" ")}`),
    leaders: state === "pre" ? [] : ((d.leaders ?? []) as any[]).flatMap(t => ((t.leaders ?? []) as any[]).slice(0, 3).flatMap(l => { const p = l.leaders?.[0]; return p?.athlete?.displayName ? [{ team: String(t.team?.displayName ?? ""), what: String(l.displayName ?? ""), player: String(p.athlete.displayName), line: String(p.displayValue ?? "") }] : []; })),
    ...(recap ? { recap: String(recap).replace(/^[—–\s]+/, "").slice(0, 400) } : {}), ...(series ? { series: String(series) } : {}), ...(win !== null ? { homeWin: win } : {}) };
}
export const loadGameFacts = async (league: ScoreLeague, id: string): Promise<GameFacts | null> => parseGame(await read(`site/v2/sports/${SCORE_FEEDS[league]}/summary?event=${encodeURIComponent(id)}`, 20_000));
/** Every main league's games on one Eastern day, written `2026-12-22`. */
export async function loadDay(day: string): Promise<ScoreGame[]> {
  const key = day.replaceAll("-", ""), hit = dayCache.get(key); if (hit && Date.now() - hit.at < 300_000) return hit.games;
  const games = readDay(key); dayCache.set(key, { at: Date.now(), games }); if (dayCache.size > 40) dayCache.delete(dayCache.keys().next().value!); return games;
}
const dayCache = new Map<string, { at: number; games: Promise<ScoreGame[]> }>();
const readDay = async (key: string): Promise<ScoreGame[]> => (await Promise.all(MAIN_LEAGUES.map(async league => ((await read(`site/v2/sports/${SCORE_FEEDS[league]}/scoreboard?dates=${key}`).catch(() => null))?.events ?? []).map((e: any) => toGame(league, e)) as ScoreGame[]))).flat();
