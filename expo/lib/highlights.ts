// The Home feed's videos: standout clips from the most talked-about recently finished games, read from the same public
// scores feed the website uses. Display-only; nothing is stored.
const FEEDS = { NFL: "football/nfl", CFB: "football/college-football", NBA: "basketball/nba", NHL: "hockey/nhl", CBB: "basketball/mens-college-basketball", MLB: "baseball/mlb", MLS: "soccer/usa.1", WNBA: "basketball/wnba" } as const;
export type FeedLeague = keyof typeof FEEDS;
export const FEED_LEAGUES = Object.keys(FEEDS) as FeedLeague[];
export type Clip = { id: string; title: string; thumb?: string; video?: string; link?: string };
export type Post = { key: string; gameId: string; league: FeedLeague; date: string; teamName: string; teamLogo?: string; opponent: string; result: string; buzz: number; clip: Clip };
type Finished = Omit<Post, "clip" | "key">;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Feed = any;

const DRAMA = /rall|stun|upset|comeback|storm|walk-off|time expires|seconds left|final seconds|overtime|\bOT\b|late|miss|title|champion/i;
const WOW = /wins|game-winning|walk-off|hail mary|one-handed|pick-six|to the house|wows|stun|storm|celebrat|impressive|breaks free|heaves|beauty|diving|leaps|hurdle|trick|blocked|fumble|intercept|champion|overtime|\d{2}-yard/i;
const DULL = /makes \d+-yard field goal|full highlights|press conference|interview|preview|recap|['‘][^'’]{8,}['’]|\bproud\b|\btalks\b|\bdiscusses\b|\breacts to\b| on (winning|losing|the win|the loss)/i;

const rank = (c: Feed) => {
  const r = Number(c?.curatedRank?.current);
  return r >= 1 && r <= 25 ? r : null;
};

/** How much a finished game is worth showing: ranked teams, tight finishes, overtime, upsets, title games and dramatic headlines all count. */
export function gameBuzz(comp: Feed): number {
  const cs: Feed[] = comp?.competitors ?? [];
  const win = cs.find((c) => c?.winner);
  const lose = cs.find((c) => c !== win);
  let buzz = 0;
  for (const c of cs) {
    const r = rank(c);
    if (r) buzz += (26 - r) / 5;
  }
  const margin = Math.abs(Number(cs[0]?.score) - Number(cs[1]?.score));
  if (Number.isFinite(margin)) buzz += margin <= 3 ? 6 : margin <= 8 ? 4 : 0;
  if (Number(comp?.status?.period) > 4) buzz += 4;
  const wr = rank(win);
  const lr = rank(lose);
  if (lr && (!wr || wr > lr)) buzz += 5;
  if ((comp?.notes ?? []).length) buzz += 4;
  if (DRAMA.test(String(comp?.headlines?.[0]?.shortLinkText ?? comp?.headlines?.[0]?.description ?? ""))) buzz += 3;
  return Math.round(buzz * 10) / 10;
}

/** Finished games told from the winner's side, most buzz first (newest first on a tie). */
export function finishedGames(data: Feed, league: FeedLeague): Finished[] {
  const out: Finished[] = [];
  for (const e of data?.events ?? []) {
    const comp = e?.competitions?.[0];
    if ((comp?.status?.type?.state ?? e?.status?.type?.state) !== "post") continue;
    const cs: Feed[] = comp?.competitors ?? [];
    const me = cs.find((c) => c?.winner) ?? cs.find((c) => c?.homeAway === "home") ?? cs[0];
    const opp = cs.find((c) => c !== me);
    if (!me?.team?.displayName || !opp) continue;
    out.push({
      gameId: String(e.id), league, date: String(e.date ?? ""), teamName: me.team.displayName, teamLogo: me.team.logo,
      opponent: opp.team?.shortDisplayName ?? opp.team?.displayName ?? "TBD",
      result: `${me.winner ? "W" : opp.winner ? "L" : "T"} ${me.score ?? ""}-${opp.score ?? ""}`, buzz: gameBuzz(comp),
    });
  }
  return out.sort((a, b) => b.buzz - a.buzz || b.date.localeCompare(a.date));
}

/** A game's best clip: big plays and game-winners beat routine ones, and interviews are left out when anything better exists. Only clips that can play here count. */
export function pickStandout(clips: Clip[]): Clip | undefined {
  const scored = clips
    .flatMap((h, i) => {
      if (!h.video) return [];
      const hits = h.title.match(new RegExp(WOW.source, "gi"))?.length ?? 0;
      const dull = DULL.test(h.title);
      return [{ h, dull, score: hits * 3 - (dull ? 9 : 0) + i / Math.max(clips.length, 1) }];
    })
    .sort((x, y) => y.score - x.score);
  const good = scored.filter((x) => !x.dull);
  return (good.length ? good : scored)[0]?.h;
}

/** Most talked-about first, each clip once. */
export function viralFirst(posts: Post[]): Post[] {
  const seen = new Set<string>();
  return [...posts].sort((a, b) => b.buzz - a.buzz || b.date.localeCompare(a.date)).filter((p) => !seen.has(p.clip.id) && Boolean(seen.add(p.clip.id)));
}
/** Posts the fan has not been shown yet. */
export const unseen = (posts: Post[], shown: readonly Post[]) => posts.filter((p) => !shown.some((s) => s.clip.id === p.clip.id));
/** One card after every `every` videos, as the website's feed does. */
export function cardEvery<V, C>(videos: V[], cards: C[], every = 6): (V | C)[] {
  const out: (V | C)[] = [];
  videos.forEach((v, i) => {
    out.push(v);
    const card = cards[Math.floor(i / every)];
    if ((i + 1) % every === 0 && card) out.push(card);
  });
  return out;
}

const day = (d: Date) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
async function board(league: FeedLeague, query: string): Promise<Feed> {
  const groups = league === "CFB" ? "groups=80&" : "";
  const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/${FEEDS[league]}/scoreboard?${groups}limit=100${query}`);
  return r.ok ? r.json() : null;
}
async function clipsOf(league: FeedLeague, gameId: string): Promise<Clip[]> {
  const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/${FEEDS[league]}/summary?event=${encodeURIComponent(gameId)}`);
  if (!r.ok) return [];
  const d = await r.json();
  return ((d.videos ?? []) as Feed[]).slice(0, 40).map((v) => ({ id: String(v.id), title: v.headline ?? "Highlight", thumb: v.thumbnail, video: v.links?.source?.HD?.href ?? v.links?.source?.href, link: v.links?.web?.href }));
}

/** One league's standout clips. The feed is read by season week or by single day: it rejects a date range. */
export async function loadLeague(league: FeedLeague, max: number, back: number): Promise<Post[]> {
  const now = await board(league, "").catch(() => null);
  if (!now) return [];
  const year = Number(now.season?.year);
  const type = Number(now.season?.type);
  const week = Number(now.week?.number);
  const asks: string[] = [];
  if (year && type && week) for (let w = week - 1; w >= Math.max(1, week - back); w--) asks.push(`&dates=${year}&seasontype=${type}&week=${w}`);
  else for (let i = 1; i <= back + 1; i++) asks.push(`&dates=${day(new Date(Date.now() - i * 86400000))}`);
  const boards: Feed[] = [now, ...(await Promise.all(asks.map((q) => board(league, q).catch(() => null))))];
  const seen = new Set<string>();
  const games = boards.flatMap((b) => (b ? finishedGames(b, league) : [])).filter((g) => !seen.has(g.gameId) && Boolean(seen.add(g.gameId))).sort((a, b) => b.buzz - a.buzz || b.date.localeCompare(a.date)).slice(0, max);
  const found = await Promise.all(games.map(async (g) => {
    try {
      const clip = pickStandout(await clipsOf(league, g.gameId));
      return clip ? { ...g, clip, key: `${g.league}-${g.gameId}-${clip.id}` } : null;
    } catch {
      return null;
    }
  }));
  return found.filter((p): p is Post => p !== null);
}

/** The feed across every league, most talked-about first. `deep` looks further back for the next batch. */
export async function loadFeed(deep = false): Promise<Post[]> {
  const all = await Promise.all(FEED_LEAGUES.map((l) => loadLeague(l, deep ? 10 : 4, deep ? 2 : 1).catch(() => [])));
  return viralFirst(all.flat());
}

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
/** The website's sample like total for a post: illustrative, the same on every visit, never stored. */
export const sampleLikes = (postId: string) => 1200 + (hash(postId) % 46800);
export function compactCount(n: number): string {
  if (n < 1000) return String(n);
  const [value, unit] = n < 999_950 ? [n / 1000, "K"] : [n / 1_000_000, "M"];
  return `${value.toFixed(1).replace(/\.0$/, "")}${unit}`;
}

/** How long ago a clip's game was, the way a feed words it: "Just now", "5 hours ago", "3 days ago", then the date. Empty when the date is unknown. */
export function ago(date: string, now = Date.now()): string {
  const then = Date.parse(date);
  if (!Number.isFinite(then)) return "";
  const minutes = Math.floor((now - then) / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} ${minutes === 1 ? "minute" : "minutes"} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} ${days === 1 ? "day" : "days"} ago`;
  return new Date(then).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" });
}
