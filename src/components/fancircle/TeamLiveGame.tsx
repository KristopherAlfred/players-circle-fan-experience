import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Radio } from "lucide-react";
import { gameForTeam, loadGame, loadScores, type ScoreGame } from "@/lib/fancircle/scores";
import { TEAM_PROFILES } from "@/lib/fancircle/teamCatalog";
import { COMMUNITY_TEAM_IDS } from "@/lib/fancircle/teamContent";
import { useFanCirclePreview } from "./PreviewContext";
import { CircleBattle } from "./GameCenterPage";
import { LiveField } from "./LiveField";

export function useScores() {
  const [games, setGames] = useState<ScoreGame[] | null>(null);
  useEffect(() => {
    let on = true;
    const run = () => loadScores().then(g => { if (on) setGames(g); });
    run(); const t = setInterval(run, 30000);
    return () => { on = false; clearInterval(t); };
  }, []);
  return games;
}

function useHomeWin(game: ScoreGame | undefined) {
  const [win, setWin] = useState<number | null>(null);
  useEffect(() => {
    if (!game || game.state === "post") return;
    let on = true;
    const run = () => loadGame(game.league, game.eventId).then(d => { if (on) setWin(d.homeWin ?? null); }).catch(() => {});
    run(); const t = setInterval(run, 30000);
    return () => { on = false; clearInterval(t); };
  }, [game?.league, game?.eventId, game?.state]);
  return win;
}

export function WinProbability({ game, homeWin }: { game: ScoreGame; homeWin?: number | null }) {
  if (homeWin == null || game.state === "post") return null;
  const away = Math.round((100 - homeWin) * 10) / 10;
  return <div className="fc-winprob" aria-label="Win probability">
    <div className="fc-winprob-labels"><span>{game.away.abbr} {away}%</span><small>Win probability</small><span>{homeWin}% {game.home.abbr}</span></div>
    <div className="fc-winprob-bar"><span style={{ width: `${away}%` }} /></div>
  </div>;
}

export function LiveGameCard({ game, battle }: { game: ScoreGame; battle?: boolean }) {
  const homeWin = useHomeWin(game);
  return <article className={`fc-team-live${game.state === "in" ? " is-live" : ""}`}>
    <Link to="/games/$league/$id" params={{ league: game.league, id: game.eventId }} className="fc-team-live-board">
      <p className="fc-eyebrow">{game.state === "in" ? <><span className="fc-live-dot" />LIVE · </> : null}{game.league} · {game.detail}</p>
      <div className="fc-team-live-row">{[game.away, game.home].map((s, i) => <div key={i} className="fc-team-live-side">{s.logo && <img src={s.logo} alt="" />}<strong>{s.rank && <i className="fc-rank">#{s.rank}</i>}{s.abbr}</strong>{game.state !== "pre" && <b>{s.score}</b>}</div>)}</div>
    </Link>
    <WinProbability game={game} homeWin={homeWin} />
    <LiveField game={game} />
    {battle && <div className="fc-team-live-battle"><CircleBattle game={game} /></div>}
  </article>;
}

/** Live/today's game for one or more teams; shows the circle battle while it runs. */
export function TeamLiveGame({ teamNames, battle = true }: { teamNames: string[]; battle?: boolean }) {
  const games = useScores();
  const list = useMemo(() => { const seen = new Set<string>(); return (games ? teamNames.map(n => gameForTeam(games, n)) : []).filter((g): g is ScoreGame => !!g && !seen.has(g.id) && !!seen.add(g.id)); }, [games, teamNames.join("|")]);
  if (!list.length) return null;
  return <section className="fc-team-live-wrap" aria-label="Your team's game">{list.map(g => <LiveGameCard key={g.id} game={g} battle={battle && g.state !== "post"} />)}</section>;
}

/** Home: featured scores for teams the fan follows or whose circles they joined. */
export function MyTeamsLive() {
  const p = useFanCirclePreview();
  const names = useMemo(() => {
    const ids = new Set(p.followedTeams);
    p.joined.forEach(c => { if (c.startsWith("fan-circle-")) ids.add(c.slice(11)); (COMMUNITY_TEAM_IDS[c] ?? []).forEach(t => ids.add(t)); });
    return TEAM_PROFILES.filter(t => ids.has(t.id)).map(t => t.name);
  }, [p.followedTeams, p.joined]);
  const games = useScores();
  const list = games ? names.map(n => gameForTeam(games, n)).filter((g, i, a): g is ScoreGame => !!g && a.findIndex(x => x?.id === g.id) === i) : [];
  if (!list.length) return null;
  return <section className="fc-my-teams-live"><div className="fc-rail-heading"><h2><Radio size={15} /> Your teams</h2><small className="fc-muted">Updates every 30 secs</small></div>
    <div className="fc-my-teams-rail">{list.map(g => <LiveGameCard key={g.id} game={g} />)}</div></section>;
}
