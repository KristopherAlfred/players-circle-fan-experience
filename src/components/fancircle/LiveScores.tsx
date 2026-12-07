import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { loadScores, type ScoreGame } from "@/lib/fancircle/scores";

const SPEED = 42; // px per second of automatic drift

export function LiveScores() {
  const [games, setGames] = useState<ScoreGame[] | null>(null);
  const [playing, setPlaying] = useState(false);
  const windowRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const paused = useRef(false);
  const dragged = useRef(false);
  const drag = useRef<{ x: number; left: number } | null>(null);

  useEffect(() => { setPlaying(!window.matchMedia("(prefers-reduced-motion: reduce)").matches); }, []);
  useEffect(() => {
    let on = true;
    const run = () => loadScores().then(g => { if (on) setGames(g); });
    run(); const t = setInterval(run, 30000);
    return () => { on = false; clearInterval(t); };
  }, []);

  // Drift by scrolling the row itself, so hovering (or dragging) can take it over.
  useEffect(() => {
    if (!playing || !games?.length) return;
    const el = windowRef.current, track = trackRef.current;
    if (!el || !track) return;
    let raf = 0, last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(64, now - last); last = now;
      const half = track.scrollWidth / 2;
      if (!paused.current && half > el.clientWidth) {
        el.scrollLeft += (dt / 1000) * SPEED;
        if (el.scrollLeft >= half) el.scrollLeft -= half;
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [playing, games]);

  const hold = () => { paused.current = true; };
  const release = () => {
    paused.current = false;
    drag.current = null;
    windowRef.current?.classList.remove("is-dragging");
  };
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = windowRef.current;
    if (!el) return;
    paused.current = true;
    if (e.pointerType !== "mouse") return; // touch and pen already slide natively
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* capture is optional */ }
    drag.current = { x: e.clientX, left: el.scrollLeft };
    dragged.current = false;
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current, el = windowRef.current;
    if (!d || !el) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 3) {
      dragged.current = true;
      el.classList.add("is-dragging");
      el.scrollLeft = d.left - dx;
    }
  };
  const onClickCapture = (e: React.MouseEvent) => {
    if (!dragged.current) return;
    e.preventDefault();
    e.stopPropagation();
    dragged.current = false;
  };

  const liveCount = games?.filter(g => g.state === "in").length ?? 0;
  return <section className="fc-live-scores" aria-label="Game scores">
    <div className="fc-live-head"><h2>{liveCount ? <><span className="fc-live-dot" />Live · {liveCount} playing</> : "Scores"}</h2><small>Updates every 30 secs</small></div>
    {games === null ? <p className="fc-muted">Loading scores…</p> : !games.length ? <p className="fc-muted">No games today.</p> :
      <div className="fc-ticker-window" ref={windowRef}
        onPointerEnter={hold} onPointerLeave={release}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={release} onPointerCancel={release}
        onClickCapture={onClickCapture}>
        <div className="fc-ticker-track" ref={trackRef}>{[...games, ...games].map((g, idx) => <Link to="/games/$league/$id" params={{ league: g.league, id: g.eventId }} key={`${g.id}-${idx}`} draggable={false} aria-hidden={idx >= games.length ? true : undefined} tabIndex={idx >= games.length ? -1 : undefined} className={`fc-ticker-chip${g.state === "in" ? " is-live" : ""}`}>
          <span className="fc-ticker-league">{g.league}</span>
          {[g.away, g.home].map((s, i) => <span key={i} className="fc-ticker-team">{s.logo && <img src={s.logo} alt="" draggable={false} />}<strong>{s.abbr}</strong>{g.state !== "pre" && <b>{s.score}</b>}</span>)}
          <em>{g.state === "in" ? "LIVE · " : ""}{g.detail}</em>
        </Link>)}</div>
      </div>}
  </section>;
}
