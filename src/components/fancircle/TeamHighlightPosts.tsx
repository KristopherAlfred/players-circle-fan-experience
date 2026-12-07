import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Play } from "lucide-react";
import { loadGame, type Highlight, type ScoreLeague } from "@/lib/fancircle/scores";
import { loadLeagueHighlights } from "@/lib/fancircle/highlightFeed";
import { latestFinal, loadTeamSchedule, scheduleLeague } from "@/lib/fancircle/teamSchedule";
import { TEAM_PROFILES, teamById, type TeamProfile } from "@/lib/fancircle/teamCatalog";

export type HighlightPost = { key: string; name: string; abbr: string; logo?: string; teamId?: string; league: ScoreLeague; gameId: string; detail: string; highlight: Highlight };

async function standoutFor(team: TeamProfile): Promise<HighlightPost | null> {
  const league = scheduleLeague(team.sourceUrl);
  if (!league) return null;
  const game = latestFinal(await loadTeamSchedule(team.sourceUrl));
  if (!game) return null;
  const highlight = (await loadGame(league, game.id)).highlights.find(h => h.video || h.link);
  if (!highlight) return null;
  const post: HighlightPost = { key: `${league}-${game.id}`, name: team.name, abbr: team.abbr, teamId: team.id, league, gameId: game.id, detail: `${game.home ? "vs" : "@"} ${game.opponent}${game.result ? ` · ${game.result}` : ""}`, highlight };
  if (team.logo) post.logo = team.logo;
  return post;
}

async function leaguePosts(league: ScoreLeague): Promise<HighlightPost[]> {
  return (await loadLeagueHighlights(league)).map(h => {
    const team = TEAM_PROFILES.find(t => t.name.toLowerCase() === h.teamName.toLowerCase());
    const post: HighlightPost = { key: `${h.league}-${h.gameId}`, name: h.teamName, abbr: h.teamAbbr, league: h.league, gameId: h.gameId, detail: `${h.home ? "vs" : "@"} ${h.opponent} · ${h.result}`, highlight: h.highlight };
    const logo = team?.logo ?? h.teamLogo;
    if (logo) post.logo = logo;
    if (team) post.teamId = team.id;
    return post;
  });
}

/** Standout highlights: the latest finished game of each listed team, then recent games across `league`. One post per game. Real clips from the scores feed; nothing is stored. */
export function useHighlightPosts(teamIds: string[], league?: ScoreLeague, teamLimit = 4): HighlightPost[] {
  const [posts, setPosts] = useState<HighlightPost[]>([]);
  const key = teamIds.slice(0, teamLimit).join(",");
  useEffect(() => {
    let alive = true;
    const teams = key.split(",").flatMap(id => { const t = teamById(id); return t ? [t] : []; });
    Promise.all([Promise.all(teams.map(t => standoutFor(t).catch(() => null))), league ? leaguePosts(league).catch(() => []) : Promise.resolve([])]).then(([mine, more]) => {
      if (!alive) return;
      const seen = new Set<string>();
      setPosts([...mine.filter((x): x is HighlightPost => x !== null), ...more].filter(p => !seen.has(p.key) && Boolean(seen.add(p.key))));
    });
    return () => { alive = false; };
  }, [key, league]);
  return posts;
}

export function TeamHighlightPosts({ teamIds }: { teamIds: string[] }) {
  const posts = useHighlightPosts(teamIds);
  return <>{posts.map(post => <HighlightPostCard key={post.key} post={post} />)}</>;
}

export function HighlightPostCard({ post }: { post: HighlightPost }) {
  const { highlight } = post;
  const [playing, setPlaying] = useState(false);
  const media = useRef<HTMLDivElement>(null);
  const place = useRef(0);
  const full = useRef(false);
  const video = useRef<HTMLVideoElement>(null);
  const scroller = () => media.current?.closest<HTMLElement>(".fc-layout") ?? null;
  // Hold the fan's place: starting, finishing or leaving full screen (phones leave it by themselves when a clip ends) must never move the feed.
  const remember = () => { if (!full.current) place.current = scroller()?.scrollTop ?? 0; };
  const restore = () => {
    const el = scroller(); const top = place.current; if (!el) return;
    const put = () => { if (Math.abs(el.scrollTop - top) > 1) el.scrollTop = top; };
    put(); requestAnimationFrame(put); window.setTimeout(put, 350);
  };
  useEffect(() => {
    if (!playing) return;
    const el = scroller(); const v = video.current;
    const enter = () => { full.current = true; };
    const leave = () => { restore(); window.setTimeout(() => { full.current = false; }, 400); };
    const onFullscreen = () => { if (document.fullscreenElement) enter(); else if (full.current) leave(); };
    el?.addEventListener("scroll", remember, { passive: true });
    document.addEventListener("fullscreenchange", onFullscreen);
    v?.addEventListener("webkitbeginfullscreen", enter);
    v?.addEventListener("webkitendfullscreen", leave);
    return () => { el?.removeEventListener("scroll", remember); document.removeEventListener("fullscreenchange", onFullscreen); v?.removeEventListener("webkitbeginfullscreen", enter); v?.removeEventListener("webkitendfullscreen", leave); };
  }, [playing]);
  const play = () => { if (highlight.video) { remember(); setPlaying(true); } else if (highlight.link) window.open(highlight.link, "_blank", "noopener"); };
  const logo = post.logo ? <img src={post.logo} alt="" /> : <span>{post.abbr}</span>;
  return <article className="fc-social-post fc-highlight-post">
    <header>
      {post.teamId ? <Link to="/teams/$id" params={{ id: post.teamId }} className="fc-highlight-logo" aria-label={`${post.name} team page`}>{logo}</Link> : <span className="fc-highlight-logo">{logo}</span>}
      <div><strong>{post.name}</strong><small>Game highlight · {post.detail}</small></div>
    </header>
    <div className="fc-highlight-media" ref={media}>{playing && highlight.video
      ? <video ref={video} src={highlight.video} poster={highlight.thumb} controls autoPlay playsInline preload="metadata" onEnded={restore} />
      : <button type="button" onClick={play} aria-label={`Play highlight: ${highlight.title}`}>{highlight.thumb && <img src={highlight.thumb} alt="" loading="lazy" />}<span className="fc-highlight-play"><Play size={20} fill="currentColor" /></span></button>}</div>
    <p><strong>{post.name}</strong> {highlight.title}</p>
    <Link to="/games/$league/$id" params={{ league: post.league, id: post.gameId }} className="fc-social-cta">More highlights from this game <ArrowUpRight size={12} /></Link>
  </article>;
}
