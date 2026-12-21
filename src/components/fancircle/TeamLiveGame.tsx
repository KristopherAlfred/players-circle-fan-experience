import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { liveGamesFirst } from "@/lib/fancircle/homeScreen";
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

export function LiveGameCard({ game, battle, rest }: { game: ScoreGame; battle?: boolean; /** Off screen: score only, nothing fetched. */ rest?: boolean }) {
  const homeWin = useHomeWin(rest ? undefined : game);
  return <article className={`fc-team-live${game.state === "in" ? " is-live" : ""}`}>
    <Link to="/games/$league/$id" params={{ league: game.league, id: game.eventId }} className="fc-team-live-board">
      <p className="fc-eyebrow">{game.state === "in" ? <><span className="fc-live-dot" />LIVE · </> : null}{game.league} · {game.detail}</p>
      <div className="fc-team-live-row">{[game.away, game.home].map((s, i) => <div key={i} className="fc-team-live-side">{s.logo && <img src={s.logo} alt="" />}<strong>{s.rank && <i className="fc-rank">#{s.rank}</i>}{s.abbr}</strong>{game.state !== "pre" && <b>{s.score}</b>}</div>)}</div>
    </Link>
    <WinProbability game={game} homeWin={homeWin} />
    {!rest && <LiveField game={game} />}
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

/** One live game in Home's row. Only a card on screen follows its game; the rest keep the score from the scores list. */
function LiveSlide({ game }: { game: ScoreGame }) {
  const box = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(typeof IntersectionObserver === "undefined");
  useEffect(() => {
    const el = box.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const watch = new IntersectionObserver(([e]) => setSeen(!!e?.isIntersecting), { rootMargin: "120px" });
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return <div ref={box}><LiveGameCard game={game} rest={!seen} /></div>;
}

/** Home: every game in progress with its own live field, court, rink, diamond or pitch; the fan's teams lead. */
export function LiveGamesRail({ games }: { games: ScoreGame[] | null }) {
  const p = useFanCirclePreview();
  const names = useMemo(() => {
    const ids = new Set(p.followedTeams);
    p.joined.forEach(c => { if (c.startsWith("fan-circle-")) ids.add(c.slice(11)); (COMMUNITY_TEAM_IDS[c] ?? []).forEach(t => ids.add(t)); });
    return TEAM_PROFILES.filter(t => ids.has(t.id)).map(t => t.name);
  }, [p.followedTeams, p.joined]);
  const list = useMemo(() => games ? liveGamesFirst(games, names) : [], [games, names]);
  if (!list.length) return null;
  return <section className="fc-hsec fc-live-all" aria-label="Live games">
    <div className="fc-hsec-head"><h2><span className="fc-hlive-dot" aria-hidden="true" />Live Games</h2><small className="fc-muted">{list.length === 1 ? "1 game on now" : `${list.length} games on now`}</small></div>
    <div className={`fc-my-teams-rail${list.length === 1 ? " is-one" : ""}`}>{list.map(g => <LiveSlide key={g.id} game={g} />)}</div>
  </section>;
}
