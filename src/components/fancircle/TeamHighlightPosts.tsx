import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Play } from "lucide-react";
import { loadGame, type Highlight, type ScoreLeague } from "@/lib/fancircle/scores";
import { latestFinal, loadTeamSchedule, scheduleLeague, type ScheduleGame } from "@/lib/fancircle/teamSchedule";
import { teamById, type TeamProfile } from "@/lib/fancircle/teamCatalog";

type HighlightPost = { team: TeamProfile; league: ScoreLeague; game: ScheduleGame; highlight: Highlight };

async function standoutFor(team: TeamProfile): Promise<HighlightPost | null> {
  const league = scheduleLeague(team.sourceUrl);
  if (!league) return null;
  const game = latestFinal(await loadTeamSchedule(team.sourceUrl));
  if (!game) return null;
  const highlight = (await loadGame(league, game.id)).highlights.find(h => h.video || h.link);
  return highlight ? { team, league, game, highlight } : null;
}

/** Standout highlight from each team's most recent finished game, shown as a post on that team's page. Real clips from the scores feed; nothing is stored. */
export function TeamHighlightPosts({ teamIds, limit = 4 }: { teamIds: string[]; limit?: number }) {
  const [posts, setPosts] = useState<HighlightPost[]>([]);
  const key = teamIds.slice(0, limit).join(",");
  useEffect(() => {
    let alive = true;
    const teams = key.split(",").flatMap(id => { const t = teamById(id); return t ? [t] : []; });
    Promise.all(teams.map(t => standoutFor(t).catch(() => null))).then(found => { if (alive) setPosts(found.filter((x): x is HighlightPost => x !== null)); });
    return () => { alive = false; };
  }, [key]);
  return <>{posts.map(post => <HighlightPostCard key={`${post.team.id}-${post.highlight.id}`} post={post} />)}</>;
}

function HighlightPostCard({ post }: { post: HighlightPost }) {
  const { team, league, game, highlight } = post;
  const [playing, setPlaying] = useState(false);
  const play = () => highlight.video ? setPlaying(true) : highlight.link && window.open(highlight.link, "_blank", "noopener");
  return <article className="fc-social-post fc-highlight-post" data-team={team.id}>
    <header>
      <Link to="/teams/$id" params={{ id: team.id }} className="fc-highlight-logo">{team.logo ? <img src={team.logo} alt="" /> : <span>{team.abbr}</span>}</Link>
      <div><strong>{team.name}</strong><small>Game highlight · {game.home ? "vs" : "@"} {game.opponent}{game.result ? ` · ${game.result}` : ""}</small></div>
    </header>
    <div className="fc-highlight-media">{playing && highlight.video
      ? <video src={highlight.video} poster={highlight.thumb} controls autoPlay playsInline />
      : <button type="button" onClick={play} aria-label={`Play highlight: ${highlight.title}`}>{highlight.thumb && <img src={highlight.thumb} alt="" loading="lazy" />}<span className="fc-highlight-play"><Play size={20} fill="currentColor" /></span></button>}</div>
    <p><strong>{team.name}</strong> {highlight.title}</p>
    <Link to="/games/$league/$id" params={{ league, id: game.id }} className="fc-social-cta">More highlights from this game <ArrowUpRight size={12} /></Link>
  </article>;
}
