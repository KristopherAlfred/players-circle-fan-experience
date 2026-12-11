import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Play } from "lucide-react";
import { FeedVideo } from "./FeedVideo";
import { PostActions } from "./PostEngagement";
import { loadGame, type Highlight, type ScoreLeague } from "@/lib/fancircle/scores";
import { loadLeagueHighlights, loadTopicClips, pickStandout, standoutClips } from "@/lib/fancircle/highlightFeed";
import { freshViral, viralFirst, type SportOption } from "@/lib/fancircle/fanInterests";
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

/** The Home feed's highlights: `mine` from the fan's teams, leagues and clip sports, `extra` a few from other leagues for discovery.
 * Every visit draws a new mix; the more leagues a fan picks, the fewer games are read from each. */
export function useFeedHighlights(teamIds: string[], mine: ScoreLeague[], extra: ScoreLeague[], clipSports: SportOption[], enabled = true): { mine: HighlightPost[]; extra: HighlightPost[]; moments: HighlightPost[] } | null {
  const [posts, setPosts] = useState<{ mine: HighlightPost[]; extra: HighlightPost[]; moments: HighlightPost[] } | null>(null);
  const key = [teamIds.slice(0, 8).join(","), mine.join(","), extra.join(","), clipSports.map(s => s.id).join(",")].join("|");
  useEffect(() => {
    let alive = true;
    // Posts loaded for earlier picks must not linger while the new picks load.
    setPosts(null);
    if (!enabled) return;
    const [teamKey = "", mineKey = "", extraKey = "", clipKey = ""] = key.split("|");
    const leagues = (text: string) => text.split(",").filter(Boolean) as ScoreLeague[];
    const mineLeagues = leagues(mineKey);
    const teams = teamKey.split(",").flatMap(id => { const t = teamById(id); return t ? [t] : []; });
    const pool = Math.max(6, Math.ceil(FRESH_POOL / Math.max(mineLeagues.length, 1)));
    const settle = <T,>(jobs: Promise<T[]>[]) => Promise.all(jobs.map(job => job.catch(() => [] as T[]))).then(lists => lists.flat());
    Promise.all([
      Promise.all(teams.map(t => standoutFor(t, anyStandout).catch(() => null))),
      settle(mineLeagues.map(l => leaguePosts(l, true, pool))),
      settle(clipKey.split(",").flatMap(id => { const s = clipSports.find(x => x.id === id); return s ? [clipPosts(s)] : []; })),
      settle(shuffled(leagues(extraKey)).slice(0, 3).map(l => leaguePosts(l, true, 4))),
      settle(shuffled(mineLeagues).slice(0, MOMENT_LEAGUES).map(momentPosts)),
    ]).then(([team, leagueGames, clips, other, moments]) => {
      // The most talked-about games are the feed's trending moments.
      const league = leagueGames.map(p => ({ ...p, tag: MOMENT_LABELS.trending }));
      if (!alive) return;
      // The fan's teams lead; the rest is a fresh draw from the pool on every visit, shown most talked-about first.
      const teamPosts = team.filter((x): x is HighlightPost => x !== null);
      const own = unique([...teamPosts, ...viralFirst(freshViral([...league, ...clips], FRESH_SHOWN))]);
      const ownKeys = new Set(own.map(p => p.key));
      setPosts({ mine: own, extra: shuffled(unique(other).filter(p => !ownKeys.has(p.key))).slice(0, 6), moments: shuffled(unique(moments)) });
    });
    return () => { alive = false; };
  }, [key, enabled]); // eslint-disable-line react-hooks/exhaustive-deps
  return posts;
}

/** Several of the best clips from a team's most recent finished games, for a feed that shows one team only. Real clips from the scores feed. */
export function useTeamClips(teamId: string | null, games = 4, perGame = 3): HighlightPost[] {
  const [posts, setPosts] = useState<HighlightPost[]>([]);
  useEffect(() => {
    let alive = true;
    setPosts([]);
    const team = teamId ? teamById(teamId) : undefined; const league = team ? scheduleLeague(team.sourceUrl) : null;
    if (!team || !league) return;
    loadTeamSchedule(team.sourceUrl).then(schedule => Promise.all(schedule.filter(g => g.state === "post").sort((a, b) => b.date.localeCompare(a.date)).slice(0, games).map(game =>
      loadGame(league, game.id, 40).then(({ highlights }) => standoutClips(highlights, perGame).map(highlight => {
        const post: HighlightPost = { key: `${league}-${game.id}-${highlight.id}`, name: team.name, abbr: team.abbr, teamId: team.id, game: { league, id: game.id }, detail: `${game.home ? "vs" : "@"} ${game.opponent}${game.result ? ` · ${game.result}` : ""}`, highlight };
        if (team.logo) post.logo = team.logo;
        return post;
      })).catch(() => [] as HighlightPost[])))).then(lists => { if (alive) setPosts(lists.flat()); }).catch(() => {});
    return () => { alive = false; };
  }, [teamId, games, perGame]);
  return posts;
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
