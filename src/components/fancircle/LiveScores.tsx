import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Pause, Play } from "lucide-react";
import { loadScores, type ScoreGame } from "@/lib/fancircle/scores";

export function LiveScores() {
  const [games, setGames] = useState<ScoreGame[] | null>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => { setPlaying(!window.matchMedia("(prefers-reduced-motion: reduce)").matches); }, []);
  useEffect(() => {
    let on = true;
    const run = () => loadScores().then(g => { if (on) setGames(g); });
    run(); const t = setInterval(run, 30000);
    return () => { on = false; clearInterval(t); };
  }, []);
  const liveCount = games?.filter(g => g.state === "in").length ?? 0;
  return <section className="fc-live-scores" aria-label="Game scores">
    <div className="fc-live-head"><h2>{liveCount ? <><span className="fc-live-dot" />Live · {liveCount} playing</> : "Scores"}</h2><small>Updates every 30 secs</small><button type="button" className="fc-ticker-toggle" onClick={() => setPlaying(p => !p)} aria-label={playing ? "Pause scores" : "Play scores"}>{playing ? <Pause size={11} /> : <Play size={11} />}</button></div>
    {games === null ? <p className="fc-muted">Loading scores…</p> : !games.length ? <p className="fc-muted">No games today.</p> :
      <div className="fc-ticker-window"><div className={`fc-ticker-track${playing ? "" : " is-paused"}`} style={{ ["--fc-ticker-duration" as string]: `${Math.max(20, games.length * 4)}s` }}>{[...games, ...games].map((g, idx) => <Link to="/games/$league/$id" params={{ league: g.league, id: g.eventId }} key={`${g.id}-${idx}`} aria-hidden={idx >= games.length ? true : undefined} tabIndex={idx >= games.length ? -1 : undefined} className={`fc-ticker-chip${g.state === "in" ? " is-live" : ""}`}>
        <span className="fc-ticker-league">{g.league}</span>
        {[g.away, g.home].map((s, i) => <span key={i} className="fc-ticker-team">{s.logo && <img src={s.logo} alt="" />}<strong>{s.abbr}</strong>{g.state !== "pre" && <b>{s.score}</b>}</span>)}
        <em>{g.state === "in" ? "LIVE · " : ""}{g.detail}</em>
      </Link>)}</div></div>}
  </section>;
}
