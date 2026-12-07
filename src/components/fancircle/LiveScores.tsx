import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { loadScores, type ScoreGame, playoffRound } from "@/lib/fancircle/scores";

const SPEED = 42; // px per second of automatic drift
const DRAG_THRESHOLD = 8;

type PointerStart = { x: number; y: number; left: number; mouse: boolean; league: string; eventId: string };

export function LiveScores() {
  const navigate = useNavigate();
  const [games, setGames] = useState<ScoreGame[] | null>(null);
  const [playing, setPlaying] = useState(false);
  const windowRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const paused = useRef(false);
  const dragged = useRef(false);
  const suppressClick = useRef(false);
  const drag = useRef<PointerStart | null>(null);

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
    dragged.current = false;
    suppressClick.current = false;
    const anchor = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>("a.fc-ticker-chip") : null;
    const mouse = e.pointerType === "mouse";
    drag.current = { x: e.clientX, y: e.clientY, left: el.scrollLeft, mouse, league: anchor?.dataset.league ?? "", eventId: anchor?.dataset.eventId ?? "" };
    if (!mouse) return; // touch and pen already slide natively
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* capture is optional */ }
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current, el = windowRef.current;
    if (!d || !el) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (Math.hypot(dx, dy) > DRAG_THRESHOLD) dragged.current = true;
    if (!d.mouse) return;
    if (dragged.current) {
      el.classList.add("is-dragging");
      el.scrollLeft = d.left - dx;
    }
  };
  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    const isTap = d && !dragged.current && Math.hypot(e.clientX - d.x, e.clientY - d.y) <= DRAG_THRESHOLD;
    if (isTap && d.league && d.eventId) {
      e.preventDefault();
      suppressClick.current = true;
      void navigate({ to: "/games/$league/$id", params: { league: d.league, id: d.eventId } });
    }
    release();
  };
  const onClickCapture = (e: React.MouseEvent) => {
    if (!dragged.current && !suppressClick.current) return;
    e.preventDefault();
    e.stopPropagation();
    dragged.current = false;
    suppressClick.current = false;
  };

  const liveCount = games?.filter(g => g.state === "in").length ?? 0;
  return <section className="fc-live-scores" aria-label="Game scores">
    <div className="fc-live-head"><h2>{liveCount ? <><span className="fc-live-dot" />Live · {liveCount} playing</> : "Scores"}</h2><small>Updates every 30 secs</small></div>
    {games === null ? <p className="fc-muted">Loading scores…</p> : !games.length ? <p className="fc-muted">No games today.</p> :
      <div className="fc-ticker-window" ref={windowRef}
        onPointerEnter={hold} onPointerLeave={release}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={release}
        onClickCapture={onClickCapture}>
        <div className="fc-ticker-track" ref={trackRef}>{[...games, ...games].map((g, idx) => <Link to="/games/$league/$id" params={{ league: g.league, id: g.eventId }} data-league={g.league} data-event-id={g.eventId} key={`${g.id}-${idx}`} draggable={false} aria-hidden={idx >= games.length ? true : undefined} tabIndex={idx >= games.length ? -1 : undefined} className={`fc-ticker-chip${g.state === "in" ? " is-live" : ""}`}>
          <span className={`fc-ticker-league${playoffRound(g.note) ? " is-playoff" : ""}`}>{playoffRound(g.note) ? `CFP · ${playoffRound(g.note)}` : g.league}</span>
          {[g.away, g.home].map((s, i) => <span key={i} className="fc-ticker-team">{s.logo && <img src={s.logo} alt="" draggable={false} />}{s.rank && <i className="fc-rank">{s.rank}</i>}<strong>{s.abbr === "TBD" ? "TBD" : s.abbr}</strong>{g.state !== "pre" && <b>{s.score}</b>}</span>)}
          <em>{g.state === "in" ? "LIVE · " : ""}{g.detail}</em>
        </Link>)}</div>
      </div>}
  </section>;
}
