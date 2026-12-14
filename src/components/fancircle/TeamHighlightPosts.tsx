import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Play } from "lucide-react";
import { FeedVideo } from "./FeedVideo";
import { PostActions } from "./PostEngagement";
import { loadGame, type Highlight, type ScoreLeague } from "@/lib/fancircle/scores";
import { loadLeagueHighlights, loadTopicClips, pickStandout, standoutClips } from "@/lib/fancircle/highlightFeed";
import { freshViral, unseenPosts, viralFirst, type SportOption } from "@/lib/fancircle/fanInterests";
import { shuffled } from "@/lib/fancircle/shuffle";
import { loadMoments, MOMENT_LABELS } from "@/lib/fancircle/feedMoments";
import { latestFinal, loadTeamSchedule, scheduleLeague } from "@/lib/fancircle/teamSchedule";
import { TEAM_PROFILES, teamById, type TeamProfile } from "@/lib/fancircle/teamCatalog";

/** A highlight post. `game` is set for game highlights; clip posts for sports without game pages carry a `tag` instead. */
export type HighlightPost = { key: string; name: string; abbr: string; logo?: string; teamId?: string; game?: { league: ScoreLeague; id: string }; tag?: string; detail: string; highlight: Highlight; buzz?: number };

type Choose = (clips: Highlight[]) => Highlight | undefined;
/** A different one of a game's best clips on each visit. */
const anyStandout: Choose = clips => { const best = standoutClips(clips, 3); return best[Math.floor(Math.random() * best.length)]; };
const FRESH_POOL = 44, FRESH_SHOWN = 28;

async function standoutFor(team: TeamProfile, choose: Choose = pickStandout): Promise<HighlightPost | null> {
  const league = scheduleLeague(team.sourceUrl);
  if (!league) return null;
  const game = latestFinal(await loadTeamSchedule(team.sourceUrl));
  if (!game) return null;
  const highlight = choose((await loadGame(league, game.id, 40)).highlights);
  if (!highlight) return null;
  const post: HighlightPost = { key: `${league}-${game.id}`, name: team.name, abbr: team.abbr, teamId: team.id, game: { league, id: game.id }, detail: `${game.home ? "vs" : "@"} ${game.opponent}${game.result ? ` · ${game.result}` : ""}`, highlight };
  if (team.logo) post.logo = team.logo;
  return post;
}

async function leaguePosts(league: ScoreLeague, fresh: boolean, pool = FRESH_POOL): Promise<HighlightPost[]> {
  return (await (fresh ? loadLeagueHighlights(league, pool, 3, anyStandout) : loadLeagueHighlights(league))).map(h => {
    const team = TEAM_PROFILES.find(t => t.name.toLowerCase() === h.teamName.toLowerCase());
    const post: HighlightPost = { key: `${h.league}-${h.gameId}`, name: h.teamName, abbr: h.teamAbbr, game: { league: h.league, id: h.gameId }, detail: `${h.home ? "vs" : "@"} ${h.opponent} · ${h.result}`, highlight: h.highlight, buzz: h.buzz };
    const logo = team?.logo ?? h.teamLogo;
    if (logo) post.logo = logo;
    if (team) post.teamId = team.id;
    return post;
  });
}

/** Standout highlights: the latest finished game of each listed team, then recent games across `league`. One post per game. Real clips from the scores feed; nothing is stored.
 * `fresh` reloads like a social feed: every visit draws a new mix of games, clips and order from a larger pool. */
export function useHighlightPosts(teamIds: string[], league?: ScoreLeague, teamLimit = 4, fresh = false): HighlightPost[] {
  const [posts, setPosts] = useState<HighlightPost[]>([]);
  const key = teamIds.slice(0, teamLimit).join(",");
  useEffect(() => {
    let alive = true;
    const teams = key.split(",").flatMap(id => { const t = teamById(id); return t ? [t] : []; });
    Promise.all([Promise.all(teams.map(t => standoutFor(t, fresh ? anyStandout : pickStandout).catch(() => null))), league ? leaguePosts(league, fresh).catch(() => []) : Promise.resolve([])]).then(([mine, more]) => {
      if (!alive) return;
      const seen = new Set<string>();
      const all = [...mine.filter((x): x is HighlightPost => x !== null), ...more].filter(p => !seen.has(p.key) && Boolean(seen.add(p.key)));
      setPosts(fresh ? shuffled(all).slice(0, FRESH_SHOWN) : all);
    });
    return () => { alive = false; };
  }, [key, league, fresh]);
  return posts;
}

async function clipPosts(sport: SportOption): Promise<HighlightPost[]> {
  const clips = (await Promise.all(sport.clips.map(path => loadTopicClips(path).catch(() => [])))).flat();
  return clips.map(highlight => ({ key: `clip-${sport.id}-${highlight.id}`, name: sport.label, abbr: sport.icon, tag: `${sport.label} clip`, detail: "Latest", highlight }));
}
/** Debates, athlete videos, fan reactions, behind-the-scenes and trending stories from a league's news videos. */
async function momentPosts(league: ScoreLeague): Promise<HighlightPost[]> {
  return (await loadMoments(league)).map(m => ({ key: `moment-${m.clip.id}`, name: MOMENT_LABELS[m.kind], abbr: league, tag: league, detail: "Latest", highlight: m.clip }));
}
const MOMENT_LEAGUES = 5;
const unique = (posts: HighlightPost[]) => { const seen = new Set<string>(); return posts.filter(p => !seen.has(p.key) && Boolean(seen.add(p.key))); };

type FeedDraw = { mine: HighlightPost[]; extra: HighlightPost[]; moments: HighlightPost[] };
/** How often the feed looks for new highlights while it is open, and how many it adds at a time. */
const FEED_REFRESH_MS = 3 * 60_000, FEED_BATCH = 12;

/** One fresh draw of the feed: the fan's teams lead, then a new mix from the pool shown most talked-about first, plus a few from other leagues. */
async function drawFeed(teams: TeamProfile[], mineLeagues: ScoreLeague[], extraLeagues: ScoreLeague[], sports: SportOption[]): Promise<FeedDraw> {
  const pool = Math.max(6, Math.ceil(FRESH_POOL / Math.max(mineLeagues.length, 1)));
  const settle = <T,>(jobs: Promise<T[]>[]) => Promise.all(jobs.map(job => job.catch(() => [] as T[]))).then(lists => lists.flat());
  const [team, leagueGames, clips, other, moments] = await Promise.all([
    Promise.all(teams.map(t => standoutFor(t, anyStandout).catch(() => null))),
    settle(mineLeagues.map(l => leaguePosts(l, true, pool))),
    settle(sports.map(clipPosts)),
    settle(shuffled(extraLeagues).slice(0, 3).map(l => leaguePosts(l, true, 4))),
    settle(shuffled(mineLeagues).slice(0, MOMENT_LEAGUES).map(momentPosts)),
  ]);
  // The most talked-about games are the feed's trending moments.
  const league = leagueGames.map(p => ({ ...p, tag: MOMENT_LABELS.trending }));
  const teamPosts = team.filter((x): x is HighlightPost => x !== null);
  const own = unique([...teamPosts, ...viralFirst(freshViral([...league, ...clips], FRESH_SHOWN))]);
  const ownKeys = new Set(own.map(p => p.key));
  return { mine: own, extra: shuffled(unique(other).filter(p => !ownKeys.has(p.key))).slice(0, 6), moments: shuffled(unique(moments)) };
}

/** The Home feed's highlights: `posts.mine` from the fan's teams, leagues and clip sports, `posts.extra` a few from other leagues for discovery.
 * Every visit draws a new mix, and the feed keeps updating while open: it looks again every few minutes (`waiting`, moved to `top` by `showWaiting`)
 * and whenever the fan reaches the end (`later`, via `loadMore`). Updates only ever add clips not shown yet, most talked-about first. */
export function useFeedHighlights(teamIds: string[], mine: ScoreLeague[], extra: ScoreLeague[], clipSports: SportOption[], enabled = true) {
  const [posts, setPosts] = useState<FeedDraw | null>(null);
  const [later, setLater] = useState<HighlightPost[]>([]), [top, setTop] = useState<HighlightPost[]>([]), [waiting, setWaiting] = useState<HighlightPost[]>([]);
  const [busy, setBusy] = useState(false), [dry, setDry] = useState(false);
  const seen = useRef(new Set<string>()), working = useRef(false), round = useRef(0), isDry = useRef(false), draw = useRef<(() => Promise<FeedDraw>) | null>(null);
  const key = [teamIds.slice(0, 8).join(","), mine.join(","), extra.join(","), clipSports.map(s => s.id).join(",")].join("|");

  const more = useCallback(async (into: "later" | "waiting") => {
    const run = draw.current;
    if (!run || working.current) return;
    working.current = true; const started = round.current;
    if (into === "later") setBusy(true);
    try {
      const result = await run();
      if (started !== round.current) return;
      const batch = unseenPosts([...result.mine, ...result.moments], seen.current, FEED_BATCH);
      batch.forEach(p => seen.current.add(p.highlight.id));
      if (into === "later") { setLater(list => [...list, ...batch]); isDry.current = !batch.length; setDry(!batch.length); }
      else if (batch.length) setWaiting(list => [...batch, ...list]);
    } catch { /* the next look will try again */ } finally { working.current = false; if (started === round.current) setBusy(false); }
  }, []);

  useEffect(() => {
    const started = ++round.current;
    // Posts loaded for earlier picks must not linger while the new picks load.
    setPosts(null); setLater([]); setTop([]); setWaiting([]); setDry(false); setBusy(false);
    seen.current = new Set(); isDry.current = false; working.current = false; draw.current = null;
    if (!enabled) return;
    const [teamKey = "", mineKey = "", extraKey = "", clipKey = ""] = key.split("|");
    const leagues = (text: string) => text.split(",").filter(Boolean) as ScoreLeague[];
    const teams = teamKey.split(",").flatMap(id => { const t = teamById(id); return t ? [t] : []; });
    const sports = clipKey.split(",").flatMap(id => { const sport = clipSports.find(x => x.id === id); return sport ? [sport] : []; });
    const run = () => drawFeed(teams, leagues(mineKey), leagues(extraKey), sports);
    run().then(result => {
      if (started !== round.current) return;
      [...result.mine, ...result.extra, ...result.moments].forEach(p => seen.current.add(p.highlight.id));
      draw.current = run; setPosts(result);
    }).catch(() => { if (started === round.current) { draw.current = run; setPosts({ mine: [], extra: [], moments: [] }); } });
    // New highlights keep arriving while the feed is open; a fan waiting at the end gets them there.
    const timer = setInterval(() => { if (!document.hidden) void more(isDry.current ? "later" : "waiting"); }, FEED_REFRESH_MS);
    return () => clearInterval(timer);
  }, [key, enabled, more]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadMore = useCallback(() => { void more("later"); }, [more]);
  const showWaiting = useCallback(() => { setWaiting(list => { if (list.length) setTop(shown => [...list.filter(p => !shown.some(x => x.key === p.key)), ...shown]); return []; }); }, []);
  return { posts, later, top, waiting, busy, dry, loadMore, showWaiting };
}

export function TeamHighlightPosts({ teamIds }: { teamIds: string[] }) {
  const posts = useHighlightPosts(teamIds);
  return <>{posts.map(post => <HighlightPostCard key={post.key} post={post} />)}</>;
}

export function HighlightPostCard({ post }: { post: HighlightPost }) {
  const { highlight } = post;
  const id = `highlight-${post.key}`; const sharePath = post.game ? `/games/${post.game.league}/${post.game.id}` : "/feed";
  const sub = `${post.tag ?? "Game highlight"} · ${post.detail}`;
  const logo = post.logo ? <img src={post.logo} alt="" /> : <span>{post.abbr}</span>;
  return <article className="fc-social-post fc-highlight-post">
    <header>
      {post.teamId ? <Link to="/teams/$id" params={{ id: post.teamId }} className="fc-highlight-logo" aria-label={`${post.name} team page`}>{logo}</Link> : <span className="fc-highlight-logo">{logo}</span>}
      <div><strong>{post.name}</strong><small>{sub}</small></div>
    </header>
    <div className="fc-highlight-media">{highlight.video
      ? <FeedVideo src={highlight.video} {...(highlight.thumb ? { poster: highlight.thumb } : {})} label={highlight.title} reel={{ id, author: post.name, sub: sub, caption: highlight.title, sharePath, ...(post.logo ? { logo: post.logo } : {}), ...(post.teamId ? { teamId: post.teamId } : {}) }} />
      : <button type="button" onClick={() => highlight.link && window.open(highlight.link, "_blank", "noopener")} aria-label={`Open highlight: ${highlight.title}`}>{highlight.thumb && <img src={highlight.thumb} alt="" loading="lazy" />}<span className="fc-highlight-play"><Play size={20} fill="currentColor" /></span></button>}</div>
    <PostActions target={{ id, title: highlight.title, sharePath }} />
    <p><strong>{post.name}</strong> {highlight.title}</p>
    {post.game && <Link to="/games/$league/$id" params={{ league: post.game.league, id: post.game.id }} className="fc-social-cta">More highlights from this game <ArrowUpRight size={12} /></Link>}
  </article>;
}
