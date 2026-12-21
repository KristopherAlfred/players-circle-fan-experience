import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { type LivePlay, type LiveState, type Marker, type Move, PLATE, SPORT, type Sport, type Spot } from "@/lib/fancircle/livePlay";
import { loadLive, type ScoreGame } from "@/lib/fancircle/scores";

// The website's copy of the phone app's live field (expo/components/fc/LiveField.tsx): same surfaces, same ball paths.
const pitch = {
  turf: "#2f7d32",
  turfDark: "#276b2b",
  line: "rgba(255,255,255,0.85)",
  lineSoft: "rgba(255,255,255,0.45)",
  wood: "#c98f52",
  woodDark: "#b47a40",
  paint: "rgba(255,255,255,0.14)",
  ice: "#e8f0f6",
  iceRed: "#d6283b",
  iceBlue: "#2b62c4",
  dirt: "#b9834f",
  post: "#f4c93a",
  scrimmage: "#3b8cff",
  gain: "#ffd21f",
  trail: "rgba(255,255,255,0.9)",
  shadow: "rgba(0,0,0,0.45)",
  football: "#8a4b22",
  basketball: "#f08a24",
  puck: "#15161a",
  white: "#ffffff",
  rimRed: "#ff5a3c",
  net: "rgba(255,255,255,0.55)",
  fallbackHome: "#b3202c",
  fallbackAway: "#33415c",
} as const;
const SIZE: Record<Sport, [number, number]> = { football: [120, 53.3], basketball: [94, 50], hockey: [200, 85], baseball: [100, 74], soccer: [105, 68] };
const NAME: Record<Sport, string> = { football: "field", basketball: "court", hockey: "rink", baseball: "diamond", soccer: "pitch" };
const REST: Spot = { x: 0.5, y: 0.5 };
const EVERY = 10_000;
const hex = (color: string | undefined, fallback: string) => (color && /^[0-9a-f]{6}$/i.test(color) ? `#${color}` : fallback);

/** The plays of a live game, read again every ten seconds while the tab is showing. */
export function useLive(game: ScoreGame | null | undefined) {
  const [state, setState] = useState<LiveState | null>(null);
  const live = game?.state === "in";
  const league = game?.league;
  const id = game?.eventId;
  useEffect(() => {
    if (!live || !league || !id) return;
    let on = true;
    const run = () => { if (!document.hidden) loadLive(league, id).then(s => { if (on && s) setState(s); }).catch(() => {}); };
    run(); const t = setInterval(run, EVERY);
    return () => { on = false; clearInterval(t); };
  }, [live, league, id]);
  return live ? state : null;
}

function Football({ home, away, homeAbbr, awayAbbr, marker }: { home: string; away: string; homeAbbr: string; awayAbbr: string; marker: Marker | null }) {
  return (
    <>
      <rect width={120} height={53.3} rx={2.4} fill={pitch.turf} />
      {[0, 2, 4, 6, 8].map((k) => <rect key={k} x={10 + k * 10} width={10} height={53.3} fill={pitch.turfDark} opacity={0.45} />)}
      <path d="M2.4 0H10V53.3H2.4A2.4 2.4 0 0 1 0 50.9V2.4A2.4 2.4 0 0 1 2.4 0Z" fill={home} />
      <path d="M110 0H117.6A2.4 2.4 0 0 1 120 2.4V50.9A2.4 2.4 0 0 1 117.6 53.3H110Z" fill={away} />
      <text x={5} y={26.65} fill={pitch.white} fontSize={6} fontWeight="800" textAnchor="middle" transform="rotate(-90 5 26.65)" dy={2}>{homeAbbr}</text>
      <text x={115} y={26.65} fill={pitch.white} fontSize={6} fontWeight="800" textAnchor="middle" transform="rotate(90 115 26.65)" dy={2}>{awayAbbr}</text>
      {Array.from({ length: 11 }, (_, k) => <line key={k} x1={10 + k * 10} x2={10 + k * 10} y1={0} y2={53.3} stroke={pitch.line} strokeWidth={0.45} />)}
      {[20, 30, 40, 50, 40, 30, 20].map((n, k) => (
        <text key={k} x={30 + k * 10} y={47} fill={pitch.lineSoft} fontSize={4.6} fontWeight="700" textAnchor="middle">{String(n)}</text>
      ))}
      {marker?.line != null ? <line x1={marker.line * 120} x2={marker.line * 120} y1={1} y2={52.3} stroke={pitch.gain} strokeWidth={0.9} /> : null}
      {marker ? <line x1={marker.ball * 120} x2={marker.ball * 120} y1={1} y2={52.3} stroke={pitch.scrimmage} strokeWidth={0.9} /> : null}
      <path d="M1.2 22.6V30.7M118.8 22.6V30.7" stroke={pitch.post} strokeWidth={1.2} strokeLinecap="round" />
    </>
  );
}

function Basketball({ home, away }: { home: string; away: string }) {
  const half = (flip: boolean, color: string) => (
    <g transform={flip ? "translate(94 50) rotate(180)" : undefined}>
      <rect x={0} y={17} width={19} height={16} fill={color} opacity={0.85} stroke={pitch.line} strokeWidth={0.4} />
      <path d="M19 19A6 6 0 0 1 19 31" fill="none" stroke={pitch.line} strokeWidth={0.4} />
      <path d="M0 3H14A23.75 23.75 0 0 1 14 47H0" fill="none" stroke={pitch.line} strokeWidth={0.4} />
      <line x1={4} x2={4} y1={22} y2={28} stroke={pitch.white} strokeWidth={0.6} />
      <circle cx={5.25} cy={25} r={0.95} fill="none" stroke={pitch.rimRed} strokeWidth={0.5} />
    </g>
  );
  return (
    <>
      <rect width={94} height={50} rx={1.6} fill={pitch.wood} />
      {[0, 2, 4, 6, 8].map((k) => <rect key={k} y={k * 5 + 2.5} width={94} height={2.5} fill={pitch.woodDark} opacity={0.22} />)}
      <rect x={0.4} y={0.4} width={93.2} height={49.2} rx={1.4} fill="none" stroke={pitch.line} strokeWidth={0.5} />
      <line x1={47} x2={47} y1={0} y2={50} stroke={pitch.line} strokeWidth={0.4} />
      <circle cx={47} cy={25} r={6} fill="none" stroke={pitch.line} strokeWidth={0.4} />
      {half(false, away)}
      {half(true, home)}
    </>
  );
}

function Hockey() {
  return (
    <>
      <rect width={200} height={85} rx={28} fill={pitch.ice} />
      <line x1={100} x2={100} y1={0} y2={85} stroke={pitch.iceRed} strokeWidth={1.2} />
      <line x1={75} x2={75} y1={0} y2={85} stroke={pitch.iceBlue} strokeWidth={1.2} />
      <line x1={125} x2={125} y1={0} y2={85} stroke={pitch.iceBlue} strokeWidth={1.2} />
      <line x1={11} x2={11} y1={4} y2={81} stroke={pitch.iceRed} strokeWidth={0.5} />
      <line x1={189} x2={189} y1={4} y2={81} stroke={pitch.iceRed} strokeWidth={0.5} />
      <circle cx={100} cy={42.5} r={15} fill="none" stroke={pitch.iceBlue} strokeWidth={0.6} />
      {[31, 169].flatMap((x) => [20.5, 64.5].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r={15} fill="none" stroke={pitch.iceRed} strokeWidth={0.5} />))}
      <path d="M11 36.5A6 6 0 0 1 11 48.5Z" fill={pitch.iceBlue} opacity={0.35} />
      <path d="M189 36.5A6 6 0 0 0 189 48.5Z" fill={pitch.iceBlue} opacity={0.35} />
      <rect x={7.5} y={39.5} width={3.5} height={6} fill="none" stroke={pitch.iceRed} strokeWidth={0.6} />
      <rect x={189} y={39.5} width={3.5} height={6} fill="none" stroke={pitch.iceRed} strokeWidth={0.6} />
      <rect x={0.5} y={0.5} width={199} height={84} rx={27.5} fill="none" stroke={pitch.lineSoft} strokeWidth={1} />
    </>
  );
}

function Baseball() {
  // Drawn 100 by 74: home plate bottom centre, the fence across the top.
  return (
    <>
      <rect width={100} height={74} rx={2.4} fill={pitch.turfDark} />
      <path d="M50 66.6L4 33Q50 -12 96 33Z" fill={pitch.turf} />
      <path d="M50 66.6L4 33M50 66.6L96 33" stroke={pitch.line} strokeWidth={0.4} />
      <path d="M50 69L70.5 52.5L50 36L29.5 52.5Z" fill={pitch.dirt} />
      <path d="M50 64L64 52.5L50 41L36 52.5Z" fill={pitch.turf} />
      <circle cx={50} cy={52.5} r={2.2} fill={pitch.dirt} />
      {[[50, 66.6], [68, 52.5], [50, 38.5], [32, 52.5]].map(([x, y]) => <rect key={`${x}-${y}`} x={x! - 1.1} y={y! - 1.1} width={2.2} height={2.2} fill={pitch.white} transform={`rotate(45 ${x} ${y})`} />)}
    </>
  );
}

function Soccer() {
  const box = (flip: boolean) => (
    <g transform={flip ? "translate(105 68) rotate(180)" : undefined}>
      <rect x={0} y={13.85} width={16.5} height={40.3} fill="none" stroke={pitch.line} strokeWidth={0.4} />
      <rect x={0} y={24.85} width={5.5} height={18.3} fill="none" stroke={pitch.line} strokeWidth={0.4} />
      <path d="M16.5 26.7A9.15 9.15 0 0 1 16.5 41.3" fill="none" stroke={pitch.line} strokeWidth={0.4} />
      <circle cx={11} cy={34} r={0.5} fill={pitch.line} />
      <rect x={-0.2} y={30.3} width={1.6} height={7.4} fill={pitch.net} />
    </g>
  );
  return (
    <>
      <rect width={105} height={68} rx={2} fill={pitch.turf} />
      {[0, 2, 4, 6].map((k) => <rect key={k} x={k * 15} width={15} height={68} fill={pitch.turfDark} opacity={0.5} />)}
      <rect x={0.4} y={0.4} width={104.2} height={67.2} rx={1.6} fill="none" stroke={pitch.line} strokeWidth={0.5} />
      <line x1={52.5} x2={52.5} y1={0} y2={68} stroke={pitch.line} strokeWidth={0.4} />
      <circle cx={52.5} cy={34} r={9.15} fill="none" stroke={pitch.line} strokeWidth={0.4} />
      {box(false)}
      {box(true)}
    </>
  );
}

/** The dashed line the last ball travelled, in the surface's own units. */
function Trail({ move, sport }: { move: Move; sport: Sport }) {
  const [w, h] = SIZE[sport];
  const from = move.from;
  if (!from) return null;
  const bow = move.lift * h * 0.28;
  const mx = ((from.x + move.to.x) / 2) * w;
  const my = ((from.y + move.to.y) / 2) * h - bow;
  return (
    <>
      <path d={`M${from.x * w} ${from.y * h}Q${mx} ${my} ${move.to.x * w} ${move.to.y * h}`} fill="none" stroke={pitch.trail} strokeWidth={w / 190} strokeDasharray={`${w / 80} ${w / 80}`} strokeLinecap="round" opacity={0.75} />
      {move.then ? <line x1={move.to.x * w} y1={move.to.y * h} x2={move.then.x * w} y2={move.then.y * h} stroke={pitch.trail} strokeWidth={w / 190} opacity={0.5} /> : null}
    </>
  );
}

const BALL: Record<Sport, { r: number; color: string; edge: string; wide?: boolean }> = {
  football: { r: 0.045, color: pitch.football, edge: pitch.white, wide: true },
  basketball: { r: 0.048, color: pitch.basketball, edge: pitch.puck },
  hockey: { r: 0.034, color: pitch.puck, edge: pitch.white },
  baseball: { r: 0.034, color: pitch.white, edge: pitch.iceRed },
  soccer: { r: 0.038, color: pitch.white, edge: pitch.puck },
};
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);
const easeOut = (t: number) => 1 - (1 - t) ** 3;

/** The ball, thrown along the newest play's path whenever a new play arrives. */
function Ball({ sport, play, rest, tilted }: { sport: Sport; play: LivePlay | null; rest: Spot; tilted: boolean }) {
  const [w, h] = SIZE[sport];
  const ball = useRef<SVGGElement>(null);
  const shade = useRef<SVGEllipseElement>(null);
  const lies = useRef(rest);
  const thrown = useRef<string | null>(null);
  const put = (at: Spot, air: number, shown = 1) => {
    const x = at.x * w, y = at.y * h;
    ball.current?.setAttribute("transform", `translate(${x} ${y - (tilted ? air * h * 0.55 : 0)}) scale(${1 + air * (tilted ? 0.5 : 0.95)})`);
    ball.current?.setAttribute("opacity", String(shown));
    shade.current?.setAttribute("transform", `translate(${x + air * 1.2} ${y + 0.8 + air * 1.6})`);
    shade.current?.setAttribute("opacity", String(shown * (0.5 - air * 0.25)));
  };
  useEffect(() => { if (thrown.current === null) put(lies.current, 0); });
  const id = play?.id ?? null;
  useEffect(() => {
    const move = play?.move;
    if (!id || thrown.current === id) return;
    thrown.current = id;
    if (!move) return;
    const from = move.from ?? lies.current;
    const end = move.then ?? move.to;
    lies.current = move.gone ? rest : end;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { put(lies.current, 0); return; }
    const reach = Math.hypot(move.to.x - from.x, (move.to.y - from.y) * 0.5);
    const wait = 350, fly = Math.round(520 + 900 * Math.max(move.lift * 0.8, reach)), carry = move.then ? 700 : 0, fade = move.gone ? 950 : 0;
    const began = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const t = now - began - wait;
      const a = Math.min(1, Math.max(0, t / fly));
      const b = carry ? Math.min(1, Math.max(0, (t - fly) / carry)) : 0;
      const ea = move.lift > 0 ? easeInOut(a) : easeOut(a), eb = easeOut(b);
      const at = { x: (from.x + (move.to.x - from.x) * ea) * (1 - eb) + end.x * eb, y: (from.y + (move.to.y - from.y) * ea) * (1 - eb) + end.y * eb };
      const out = fade ? Math.min(1, Math.max(0, (t - fly - carry - 500) / 400)) : 0;
      if (t >= fly + carry + fade) { put(lies.current, 0); return; }
      put(at, Math.sin(Math.PI * ea) * move.lift, 1 - out);
      frame = requestAnimationFrame(step);
    };
    put(from, 0);
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
    // The resting spot is read when the play arrives; a later change of it must not replay the throw.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  const kind = BALL[sport];
  const r = h * kind.r;
  return <>
    <ellipse ref={shade} rx={r * 1.1} ry={r * 0.7} fill={pitch.shadow} />
    <g ref={ball}><ellipse rx={kind.wide ? r * 1.3 : r} ry={kind.wide ? r * 0.8 : r} fill={kind.color} stroke={kind.edge} strokeWidth={h / 160} /></g>
  </>;
}

/** One playing surface with its ball, lying flat; the caller tilts or turns it. */
function Surface({ game, state, tilted }: { game: ScoreGame; state: LiveState | null; tilted: boolean }) {
  const sport = SPORT[game.league];
  const [w, h] = SIZE[sport];
  const last = state?.plays[state.plays.length - 1] ?? null;
  // The newest play that moved the ball: a timeout or a substitution keeps the last throw on the field.
  const moved = useMemo(() => [...(state?.plays ?? [])].reverse().find(p => p.move) ?? null, [state]);
  const home = hex(game.home.color, pitch.fallbackHome);
  const away = hex(game.away.color, pitch.fallbackAway);
  const rest = sport === "football" && state?.marker ? { x: state.marker.ball, y: 0.5 } : sport === "baseball" ? PLATE : REST;
  return <svg className="fc-lf-surface" viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
    {sport === "football" ? <Football home={home} away={away} homeAbbr={game.home.abbr} awayAbbr={game.away.abbr} marker={state?.marker ?? null} /> : sport === "basketball" ? <Basketball home={home} away={away} /> : sport === "hockey" ? <Hockey /> : sport === "baseball" ? <Baseball /> : <Soccer />}
    {moved?.move && moved === last ? <Trail move={moved.move} sport={sport} /> : null}
    <Ball sport={sport} play={moved} rest={rest} tilted={tilted} />
  </svg>;
}

function Above({ game, state, onClose }: { game: ScoreGame; state: LiveState | null; onClose: () => void }) {
  const sport = SPORT[game.league];
  const [w, h] = SIZE[sport];
  const close = useRef<HTMLButtonElement>(null);
  const plays = useMemo(() => [...(state?.plays ?? [])].reverse().slice(0, 14), [state]);
  useEffect(() => {
    close.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  // The diamond already reads upright; every other surface is turned so its length runs down the screen.
  const upright = sport !== "baseball";
  return <div className="fc-lf-above" role="dialog" aria-modal="true" aria-label={`${game.away.name} at ${game.home.name}, seen from above`}>
    <header className="fc-lf-above-head">
      <div className="fc-lf-score">
        <span>{game.away.logo && <img src={game.away.logo} alt={game.away.name} />}<b>{game.away.score}</b></span>
        <p><i><span className="fc-live-dot" />Live · {game.league}</i>{game.detail}{state?.marker?.text ? <small>{state.marker.text}</small> : null}</p>
        <span><b>{game.home.score}</b>{game.home.logo && <img src={game.home.logo} alt={game.home.name} />}</span>
      </div>
      <button ref={close} type="button" className="fc-lf-close" aria-label="Close the top-down view" onClick={onClose}><X size={16} /></button>
    </header>
    <div className="fc-lf-above-body">
      <div className="fc-lf-lens" style={upright ? { aspectRatio: `${h} / ${w}` } : { aspectRatio: `${w} / ${h}`, width: "100%" }}>
        <div className={upright ? "fc-lf-turn" : "fc-lf-flat"} style={upright ? { width: `${(w / h) * 100}%`, aspectRatio: `${w} / ${h}` } : undefined}><Surface game={game} state={state} tilted={false} /></div>
      </div>
      <p className="fc-lf-note">Drawn from the live play-by-play feed, a few seconds behind the broadcast.</p>
      {plays.length ? <ul className="fc-lf-plays">{plays.map(p => { const side = p.side ? game[p.side] : null; return <li key={p.id}>
        {side?.logo ? <img src={side.logo} alt="" /> : <span />}
        <div><strong className={p.score ? "is-score" : ""}>{p.title}</strong><p>{p.text}</p></div>
      </li>; })}</ul> : <p className="fc-lf-note">Plays appear here as the feed reports them.</p>}
    </div>
  </div>;
}

/** A live game as a small tilted field, court, rink, diamond or pitch: the ball follows each play the feed reports, and a tap rises to the view from above. Draws nothing unless the game is live. */
export function LiveField({ game }: { game: ScoreGame }) {
  const state = useLive(game);
  const [host, setHost] = useState<Element | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  if (game.state !== "in") return null;
  const sport = SPORT[game.league];
  const last = state?.plays[state.plays.length - 1] ?? null;
  const side = last?.side ? game[last.side] : null;
  return <div className="fc-lf">
    <button ref={button} type="button" className="fc-lf-open" aria-label={`Live ${NAME[sport]}. ${last?.text ?? ""} Open the view from above`} onClick={() => setHost(button.current?.closest(".fc-app") ?? document.body)}>
      {state?.marker?.text ? <span className="fc-lf-down">{state.marker.text}</span> : null}
      <span className="fc-lf-stage"><span className="fc-lf-tilt"><Surface game={game} state={state} tilted /></span></span>
      <span className="fc-lf-last">
        {side?.logo ? <img src={side.logo} alt="" /> : <i />}
        <span><b>{last?.title ?? "Waiting for the next play"}{last ? <em>Last play</em> : null}</b>{last?.text ? <small>{last.text}</small> : null}</span>
      </span>
    </button>
    {host && createPortal(<Above game={game} state={state} onClose={() => setHost(null)} />, host)}
  </div>;
}
