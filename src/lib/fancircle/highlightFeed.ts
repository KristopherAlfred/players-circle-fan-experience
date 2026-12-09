// Standout highlights from the most talked-about recently finished games in one league, read from the same public scores feed. Display-only; nothing is stored.
import { loadGame, SCORE_FEEDS, type Highlight, type ScoreLeague } from "./scores";

export type LeagueHighlight = { gameId: string; league: ScoreLeague; date: string; teamName: string; teamAbbr: string; teamLogo?: string; opponent: string; home: boolean; result: string; buzz: number; highlight: Highlight };
type FinishedGame = Omit<LeagueHighlight, "highlight">;

const DRAMA = /rall|stun|upset|comeback|storm|walk-off|time expires|seconds left|final seconds|overtime|\bOT\b|late|miss|title|champion/i;
const WOW = /wins|game-winning|walk-off|hail mary|one-handed|pick-six|to the house|wows|stun|storm|celebrat|impressive|breaks free|heaves|beauty|diving|leaps|hurdle|trick|blocked|fumble|intercept|champion|overtime|\d{2}-yard/i;
const DULL = /makes \d+-yard field goal|full highlights|press conference|interview|preview|recap|['‘][^'’]{8,}['’]|\bproud\b|\btalks\b|\bdiscusses\b|\breacts to\b| on (winning|losing|the win|the loss)/i;

/* eslint-disable @typescript-eslint/no-explicit-any */
const rank = (c: any) => { const r = Number(c?.curatedRank?.current); return r >= 1 && r <= 25 ? r : null; };

/** How much a finished game is worth showing: ranked teams, tight finishes, overtime, upsets, title games and dramatic headlines all count. */
export function gameBuzz(comp: any): number {
  const cs: any[] = comp?.competitors ?? [];
  const win = cs.find(c => c?.winner); const lose = cs.find(c => c !== win);
  let buzz = 0;
  for (const c of cs) { const r = rank(c); if (r) buzz += (26 - r) / 5; }
  const margin = Math.abs(Number(cs[0]?.score) - Number(cs[1]?.score));
  if (Number.isFinite(margin)) buzz += margin <= 3 ? 6 : margin <= 8 ? 4 : 0;
  if (Number(comp?.status?.period) > 4) buzz += 4;
  const wr = rank(win), lr = rank(lose);
  if (lr && (!wr || wr > lr)) buzz += 5;
  if ((comp?.notes ?? []).length) buzz += 4;
  if (DRAMA.test(String(comp?.headlines?.[0]?.shortLinkText ?? comp?.headlines?.[0]?.description ?? ""))) buzz += 3;
  return Math.round(buzz * 10) / 10;
}

/** Finished games told from the winner's side, most buzz first (newest first on a tie). */
export function finishedGames(data: any, league: ScoreLeague): FinishedGame[] {
  const out: FinishedGame[] = [];
  for (const e of data?.events ?? []) {
    const comp = e?.competitions?.[0];
    if ((comp?.status?.type?.state ?? e?.status?.type?.state) !== "post") continue;
    const cs: any[] = comp?.competitors ?? [];
    const me = cs.find(c => c?.winner) ?? cs.find(c => c?.homeAway === "home") ?? cs[0];
    const opp = cs.find(c => c !== me);
    if (!me?.team?.displayName || !opp) continue;
    const g: FinishedGame = { gameId: String(e.id), league, date: String(e.date ?? ""), teamName: me.team.displayName, teamAbbr: me.team.abbreviation ?? "", opponent: opp.team?.shortDisplayName ?? opp.team?.displayName ?? "TBD", home: me.homeAway === "home", result: `${me.winner ? "W" : opp.winner ? "L" : "T"} ${me.score ?? ""}-${opp.score ?? ""}`, buzz: gameBuzz(comp) };
    if (me.team.logo) g.teamLogo = me.team.logo;
    out.push(g);
  }
  return out.sort((a, b) => b.buzz - a.buzz || b.date.localeCompare(a.date));
}

/** A game's best clips, best first: big plays and game-winners beat routine ones, later plays break ties, and interviews or routine clips are left out when anything better exists. */
export function standoutClips(highlights: Highlight[], max = 3): Highlight[] {
  const scored = highlights.flatMap((h, i) => {
    if (!h.video && !h.link) return [];
    const hits = h.title.match(new RegExp(WOW.source, "gi"))?.length ?? 0;
    const dull = DULL.test(h.title);
    return [{ h, dull, score: hits * 3 - (dull ? 9 : 0) + (h.video ? 2 : 0) + i / Math.max(highlights.length, 1) }];
  }).sort((x, y) => y.score - x.score);
  const good = scored.filter(x => !x.dull);
  return (good.length ? good : scored).slice(0, max).map(x => x.h);
}

/** The one clip to post from a game. */
export const pickStandout = (highlights: Highlight[]): Highlight | undefined => standoutClips(highlights, 1)[0];

async function board(league: ScoreLeague, query: string): Promise<any> {
  const groups = league === "CFB" ? "groups=80&" : "";
  const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/${SCORE_FEEDS[league]}/scoreboard?${groups}limit=100${query}`);
  return r.ok ? r.json() : null;
}

/** Standout clips from the most talked-about games of the last few weeks of the season; `choose` picks the clip for each game. */
export async function loadLeagueHighlights(league: ScoreLeague, max = 18, weeksBack = 2, choose: (clips: Highlight[]) => Highlight | undefined = pickStandout): Promise<LeagueHighlight[]> {
  const now = await board(league, "");
  if (!now) return [];
  const year = Number(now.season?.year), type = Number(now.season?.type), week = Number(now.week?.number);
  const boards: any[] = [now];
  if (year && type && week) {
    const asks: string[] = [];
    for (let w = week - 1; w >= Math.max(1, week - weeksBack); w--) asks.push(`&dates=${year}&seasontype=${type}&week=${w}`);
    if (type === 3) asks.push(`&dates=${year}&seasontype=2&week=15`, `&dates=${year}&seasontype=2&week=14`);
    boards.push(...await Promise.all(asks.map(q => board(league, q).catch(() => null))));
  } else {
    // Leagues that play daily have no season week: read each of the last few days on its own (a date range is rejected).
    const asks = Array.from({ length: Math.max(weeksBack, 2) + 1 }, (_, i) => `&dates=${dayKey(new Date(Date.now() - (i + 1) * 86400000))}`);
    boards.push(...await Promise.all(asks.map(q => board(league, q).catch(() => null))));
  }
  const seen = new Set<string>();
  const games = boards.flatMap(b => b ? finishedGames(b, league) : []).filter(g => !seen.has(g.gameId) && Boolean(seen.add(g.gameId))).sort((a, b) => b.buzz - a.buzz || b.date.localeCompare(a.date)).slice(0, max);
  const found = await Promise.all(games.map(async g => {
    try { const highlight = choose((await loadGame(league, g.gameId, 40)).highlights); return highlight ? { ...g, highlight } : null; } catch { return null; }
  }));
  return found.filter((x): x is LeagueHighlight => x !== null);
}

/** A calendar day as the scores feed expects it, for example 20261206. */
export const dayKey = (day: Date) => `${day.getFullYear()}${String(day.getMonth() + 1).padStart(2, "0")}${String(day.getDate()).padStart(2, "0")}`;

type NewsMedia = { id: string; headline: string; href: string; image?: string };
/** Video stories in a sport's news feed, newest first; `mediaClip` reads the video behind one. */
export async function newsMedia(path: string): Promise<NewsMedia[]> {
  const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/${path}/news?limit=50`);
  if (!r.ok) return [];
  return ((await r.json())?.articles ?? []).filter((a: any) => a?.type === "Media" && a?.links?.api?.self?.href && a?.headline).map((a: any) => {
    const item: NewsMedia = { id: String(a.id ?? a.links.api.self.href), headline: String(a.headline), href: String(a.links.api.self.href).replace(/^http:/, "https:") };
    const image = a.images?.[0]?.url; if (image) item.image = image;
    return item;
  });
}
export async function mediaClip(item: NewsMedia): Promise<Highlight | null> {
  try {
    const v = (await (await fetch(item.href)).json())?.videos?.[0];
    const video = v?.links?.source?.HD?.href ?? v?.links?.source?.href;
    if (!video) return null;
    const clip: Highlight = { id: item.id, title: item.headline, video };
    const thumb = v.thumbnail ?? item.image; if (thumb) clip.thumb = thumb;
    return clip;
  } catch { return null; }
}

/** Recent video clips for a sport without game pages (tennis, golf, fights), best first. Empty when the feed has none right now. */
export async function loadTopicClips(path: string, max = 3): Promise<Highlight[]> {
  const clips = await Promise.all((await newsMedia(path)).slice(0, 8).map(mediaClip));
  return standoutClips(clips.filter((c): c is Highlight => c !== null), max);
}
