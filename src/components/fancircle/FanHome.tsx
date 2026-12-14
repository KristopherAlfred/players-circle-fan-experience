import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type MouseEvent as ReactMouseEvent, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { animate, motion, useMotionValue, useMotionValueEvent, useReducedMotion, useSpring, useTransform, type MotionValue, type PanInfo } from "motion/react";
import { ChevronRight, Layers, MapPin, Martini, Play, Ticket, Users, UsersRound, Utensils, type LucideIcon } from "lucide-react";
import ticketPhoto from "@/assets/fancircle/home/chiefs-quarterback-portrait.jpg.asset.json";
import watchPhoto from "@/assets/fancircle/home/cowboys-fans-cheering.jpg.asset.json";
import barPhoto from "@/assets/fancircle/home/sports-bar-screens.jpg.asset.json";
import circlePhoto from "@/assets/fancircle/home/longhorns-student-fans.jpg.asset.json";
import { loadGame, loadScores, playoffRound, type ScoreGame, type ScoreLeague } from "@/lib/fancircle/scores";
import { loadTeamSchedule, scheduleLeague } from "@/lib/fancircle/teamSchedule";
import { teamById } from "@/lib/fancircle/teamCatalog";
import { feedLeagues, useFanInterests, NO_INTERESTS } from "@/lib/fancircle/fanInterests";
import { carouselOffset, carouselSnap, gameWhen, liveNowGames, matchupCounts, newWheelSwipe, nextScheduled, nickname, pickNextGame, wheelSwipeStep } from "@/lib/fancircle/homeScreen";
import { HomeReservations } from "./ReservationCard";
import { useFanCirclePreview } from "./PreviewContext";
import { FEATURED_GAME, gameTimeET, matchupTitle } from "@/lib/fancircle/tickets";
import { FEATURED_ART, FEATURED_HEADS, FeaturedMarks, FeaturedMatchup } from "./TicketPages";

/** Track on a stationary host; the artwork, glass and controls move together. */
function FeaturedGlass({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const rx = useSpring(0, { stiffness: 220, damping: 28, mass: .6 });
  const ry = useSpring(0, { stiffness: 220, damping: 28, mass: .6 });
  const lift = useSpring(0, { stiffness: 220, damping: 28, mass: .6 });
  const open = () => { void navigate({ to: "/tickets/$league/$id", params: { league: FEATURED_GAME.league, id: FEATURED_GAME.eventId }, search: {}, viewTransition: !reduceMotion }); };
  const click = (e: ReactMouseEvent<HTMLElement>) => {
    if (e.target instanceof Element && e.target.closest("a, button")) return;
    open();
  };
  const key = (e: ReactKeyboardEvent<HTMLElement>) => {
    if (e.target !== e.currentTarget || e.key !== "Enter") return;
    e.preventDefault(); open();
  };
  const reset = () => { rx.set(0); ry.set(0); lift.set(0); };
  const follow = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || !window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) { reset(); return; }
    const b = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - b.left) / b.width));
    const y = Math.max(0, Math.min(1, (e.clientY - b.top) / b.height));
    rx.set((.5 - y) * 16); ry.set((x - .5) * 16); lift.set(-6);
    e.currentTarget.style.setProperty("--feat-shine-x", `${x * 100}%`);
    e.currentTarget.style.setProperty("--feat-shine-y", `${y * 100}%`);
  };
  return <div className="fc-hfeat-host" onPointerMove={follow} onPointerLeave={reset} onPointerCancel={reset}>
    <motion.article className="fc-hnext fc-hfeat" role="link" tabIndex={0} aria-label="View Miami vs Texas Tech tickets" onClick={click} onKeyDown={key} style={{ rotateX: rx, rotateY: ry, y: lift }}>{children}<i className="fc-hfeat-sheen" aria-hidden="true" /></motion.article>
  </div>;
}

type Card = { key: string; title: string; lines: [string, string]; text: string; Icon: LucideIcon; image: string; to: "/discover" | "/circles" | "/tickets" | "/where-to-watch"; focus: string };
// Circular order: the first card opens in the centre, the last sits on its left and the second on its right.
const CARDS: Card[] = [
  { key: "tickets", title: "Game Tickets", lines: ["Game", "Tickets"], text: "Buy tickets, go with your circle, and experience the game together.", Icon: Ticket, image: ticketPhoto.url, to: "/tickets", focus: "50% 18%" },
  { key: "restaurants", title: "Restaurants & Bars", lines: ["Restaurants", "& Bars"], text: "Find the best spots showing the game near you.", Icon: Utensils, image: barPhoto.url, to: "/where-to-watch", focus: "52% 50%" },
  { key: "circles", title: "Fan Circles", lines: ["Fan", "Circles"], text: "Find your people for every team and every city.", Icon: Users, image: circlePhoto.url, to: "/circles", focus: "46% 40%" },
  { key: "watch", title: "Watch Parties", lines: ["Watch", "Parties"], text: "Join fans near you and watch the game together.", Icon: UsersRound, image: watchPhoto.url, to: "/discover", focus: "57% 50%" },
];
const COUNT = CARDS.length;
const SIDE_X = 156; // how far a side panel stands from the centre, leaving a clear gap beside the front panel
const STEP = 142; // finger travel, in px, that moves the carousel by one card
const SPRING = { type: "spring", stiffness: 190, damping: 26, mass: .9 } as const;
const GLIDE = { duration: 1.15, ease: [.65, 0, .35, 1] } as const; // the unhurried slide the carousel makes on its own
const DWELL = 3800; // ms the carousel rests on a card before sliding to the next one
// Where a panel sits for each distance from the centre: -2 (out of sight past the left side) … 0 (front) … 2 (out of sight past the right side).
// Panels leave and arrive past the sides rather than behind the front panel, so their lit edges never cross.
const mix = (d: number, values: number[]) => { const at = Math.min(3, Math.max(0, Math.floor(d + 2))); const t = d + 2 - at; return (values[at] ?? 0) + ((values[at + 1] ?? 0) - (values[at] ?? 0)) * t; };

function Panel({ card, index, position, front, onShow }: { card: Card; index: number; position: MotionValue<number>; front: boolean; onShow: () => void }) {
  const tiltX = useSpring(0, { stiffness: 220, damping: 28, mass: .6 });
  const tiltY = useSpring(0, { stiffness: 220, damping: 28, mass: .6 });
  const tiltXStyle = useTransform(tiltX, v => `${v}deg`);
  const tiltYStyle = useTransform(tiltY, v => `${v}deg`);
  const resetTilt = () => {
    tiltX.set(0);
    tiltY.set(0);
  };
  const followMouse = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse" || event.buttons || !window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) { resetTilt(); return; }
    const bounds = event.currentTarget.getBoundingClientRect();
    if (!bounds?.width || !bounds.height) return;
    // Measure the stable carousel panel, not the tilted face, to avoid pointer-feedback wobble.
    const x = Math.max(-1, Math.min(1, (event.clientX - bounds.left) / bounds.width * 2 - 1));
    const y = Math.max(-1, Math.min(1, (event.clientY - bounds.top) / bounds.height * 2 - 1));
    tiltX.set(-y * 8);
    tiltY.set(x * 8);
  };
  const d = useTransform(position, p => carouselOffset(index, p, COUNT));
  const x = useTransform(d, v => mix(v, [-SIDE_X * 1.9, -SIDE_X, 0, SIDE_X, SIDE_X * 1.9]));
  const rotateY = useTransform(d, v => mix(v, [-62, -49, 0, 49, 62]));
  const width = useTransform(d, v => mix(v, [96, 112, 212, 112, 96]));
  const height = useTransform(d, v => mix(v, [250, 282, 312, 282, 250]));
  const y = useTransform(d, v => mix(v, [22, 13, 0, 13, 22]));
  const opacity = useTransform(d, v => Math.min(1, Math.max(0, 2.4 - Math.abs(v) * 1.4)));
  const zIndex = useTransform(d, v => Math.round(30 - Math.abs(v) * 10));
  // The front and side captions are separate fixed-size layers; one fades out before the other fades in, so the words never overlap, never re-wrap or jump mid-swipe.
  const bigCopy = useTransform(d, v => Math.min(1, Math.max(0, 1.4 - Math.abs(v) * 3.2)));
  const smallCopy = useTransform(d, v => Math.min(1, Math.max(0, Math.abs(v) * 3.2 - 1.8)));
  // Each caption shrinks and grows with its panel, so it is never clipped by the glass edge.
  const bigScale = useTransform(width, w => w / 212);
  const smallScale = useTransform(width, w => w / 128);
  // Keep side captions centred within the glass, with room beside the bevel even at the narrowest angle.
  const [hidden, setHidden] = useState(() => Math.abs(carouselOffset(index, position.get(), COUNT)) > 1.5);
  useMotionValueEvent(d, "change", v => setHidden(Math.abs(v) > 1.5));
  return <motion.div className="fc-h3d-slot" style={{ zIndex }}>
    <motion.div className={`fc-h3d-card ${front ? "is-center" : hidden ? "is-back" : "is-side"}`} style={{ x, y, rotateY, width, height, opacity }} aria-hidden={hidden ? true : undefined} onPointerMove={followMouse} onPointerLeave={resetTilt} onPointerDown={resetTilt} onPointerCancel={resetTilt}>
      <motion.div className="fc-h3d-face" style={{ "--fch-tilt-x": tiltXStyle, "--fch-tilt-y": tiltYStyle } as React.CSSProperties}>
        <img src={card.image} alt="" draggable={false} style={{ objectPosition: card.focus }} loading={index === 0 ? "eager" : "lazy"} fetchPriority={index === 0 ? "high" : "auto"} />
        <motion.div className="fc-h3d-copy is-big" style={{ opacity: bigCopy, scale: bigScale }}><card.Icon aria-hidden="true" strokeWidth={1.7} /><strong>{card.title}</strong></motion.div>
        <motion.div className="fc-h3d-copy is-small" style={{ opacity: smallCopy, scale: smallScale }} aria-hidden="true"><card.Icon strokeWidth={1.7} /><strong>{card.lines[0]}<br />{card.lines[1]}</strong></motion.div>
        <span className="fc-h3d-glass" aria-hidden="true" />
      </motion.div>
      {front
          ? card.key === "watch"
            ? <Link className="fc-h3d-hit" to="/discover" search={{ cat: "Watch Parties" }} aria-label={`Open ${card.title}`} draggable={false} />
            : <Link className="fc-h3d-hit" to={card.to} aria-label={`Open ${card.title}`} draggable={false} />
          : <button type="button" className="fc-h3d-hit" tabIndex={hidden ? -1 : 0} aria-label={`Show ${card.title}`} onClick={onShow} />}
      <div className="fc-h3d-face fc-h3d-reflect" aria-hidden="true"><img src={card.image} alt="" draggable={false} style={{ objectPosition: card.focus }} loading="lazy" /><span className="fc-h3d-glass" /></div>
    </motion.div>
  </motion.div>;
}

function GlassCarousel() {
  const position = useMotionValue(0); // keeps counting past the ends, so the loop never rewinds
  const [active, setActive] = useState(0);
  const still = useReducedMotion();
  const stage = useRef<HTMLDivElement>(null);
  const from = useRef(0);
  const swiped = useRef(false);
  const gesture = useRef<{ id: number; x: number; y: number } | null>(null);
  const section = useRef<HTMLElement>(null);
  const speed = useRef({ x: 0, t: 0, v: 0 }); // finger speed in px/ms, for flick snapping
  const wheel = useRef({ swipe: newWheelSwipe(), started: false, from: 0, timer: null as ReturnType<typeof setTimeout> | null });
  useMotionValueEvent(position, "change", p => setActive(((Math.round(p) % COUNT) + COUNT) % COUNT));
  // The carousel slides left on its own and rests on each card. Swiping only postpones the next slide; choosing a card
  // with a dot, a side card or the keyboard stops it. It never starts for visitors who prefer reduced motion.
  const auto = useRef({ on: true, last: 0 });
  const touched = () => { auto.current.last = performance.now(); };
  const stopAuto = () => { auto.current.on = false; };
  useEffect(() => {
    if (still) return;
    auto.current.last = performance.now();
    const timer = setInterval(() => {
      const a = auto.current, el = section.current;
      if (!a.on || !el || document.hidden || gesture.current || wheel.current.started || performance.now() - a.last < DWELL) return;
      const box = el.getBoundingClientRect();
      if (box.bottom < 0 || box.top > window.innerHeight) return;
      a.last = performance.now() + GLIDE.duration * 1000;
      animate(position, Math.round(position.get()) + 1, GLIDE);
    }, 250);
    return () => clearInterval(timer);
  }, [position, still]);
  const settle = (target: number, velocity = 0) => { touched(); if (still) position.set(target); else animate(position, target, { ...SPRING, velocity }); };
  const show = (index: number) => { stopAuto(); settle(position.get() + carouselOffset(index, position.get(), COUNT)); };
  const dropWheel = () => { const w = wheel.current; if (w.timer) clearTimeout(w.timer); w.timer = null; w.started = false; w.swipe = newWheelSwipe(); };

  // Two-finger trackpad swipes. React's own wheel handler is passive, so this native one can keep a horizontal
  // gesture from scrolling the page or triggering the browser's back/forward swipe; vertical gestures pass through.
  useEffect(() => {
    const el = section.current;
    if (!el) return;
    // The cards flow with the trackpad for as long as its momentum runs, then glide onto the nearest card.
    const finish = () => {
      const w = wheel.current;
      if (w.started) { const target = carouselSnap(w.from, position.get()); if (still) position.set(target); else animate(position, target, SPRING); }
      w.timer = null; w.started = false; w.swipe = newWheelSwipe(); auto.current.last = performance.now();
    };
    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || gesture.current) return;
      const w = wheel.current;
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 280 : 1;
      const sideways = event.shiftKey && event.deltaX === 0;
      const travel = wheelSwipeStep(w.swipe, (sideways ? event.deltaY : event.deltaX) * unit, sideways ? 0 : event.deltaY * unit);
      if (w.timer) clearTimeout(w.timer);
      w.timer = setTimeout(finish, 110);
      if (travel === null) return;
      event.preventDefault();
      if (!w.started) { w.started = true; position.stop(); w.from = position.get(); }
      position.set(position.get() + travel / STEP);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => { el.removeEventListener("wheel", onWheel); if (wheel.current.timer) clearTimeout(wheel.current.timer); };
  }, [position, still]);

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary || event.button !== 0) return;
    dropWheel(); touched();
    swiped.current = false;
    speed.current = { x: event.clientX, t: event.timeStamp, v: 0 };
    gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
  };
  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const start = gesture.current;
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x, dy = event.clientY - start.y;
    if (!swiped.current) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) return;
      if (Math.abs(dy) > Math.abs(dx)) { gesture.current = null; return; }
      position.stop();
      from.current = position.get();
      swiped.current = true;
      // Keep the gesture on the stable stage when the front card changes from a button to a link.
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    const dt = event.timeStamp - speed.current.t;
    if (dt > 0) speed.current = { x: event.clientX, t: event.timeStamp, v: speed.current.v * .4 + ((event.clientX - speed.current.x) / dt) * .6 };
    position.set(from.current - dx / STEP);
  };
  const onPointerEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (gesture.current?.id !== event.pointerId) return;
    gesture.current = null;
    if (swiped.current) {
      // A finger that paused before lifting carries no flick.
      const v = event.timeStamp - speed.current.t > 90 ? 0 : Math.max(-6, Math.min(6, (-speed.current.v * 1000) / STEP));
      settle(carouselSnap(from.current, position.get(), v), v);
    }
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  };
  const onClickCapture = (event: ReactMouseEvent) => { if (!swiped.current) return; swiped.current = false; event.preventDefault(); event.stopPropagation(); };
  return <section ref={section} className="fc-h3d" aria-roledescription="carousel" aria-label="What’s on FanCircle">
    <div ref={stage} className="fc-h3d-stage" role="group" aria-label="Swipe through FanCircle experiences" tabIndex={0} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerEnd} onPointerCancel={onPointerEnd} onClickCapture={onClickCapture} onKeyDown={event => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault(); stopAuto(); settle(Math.round(position.get()) + (event.key === "ArrowRight" ? 1 : -1));
    }}>
      {CARDS.map((card, index) => <Panel key={card.key} card={card} index={index} position={position} front={index === active} onShow={() => show(index)} />)}
    </div>
    <div className="fc-h3d-controls">
      <div className="fc-h3d-dots">{CARDS.map((card, index) => <button type="button" key={card.key} className={index === active ? "is-active" : ""} aria-label={`Show ${card.title}`} aria-current={index === active ? "true" : undefined} onClick={() => show(index)} />)}</div>
    </div>
  </section>;
}

const LEAGUE_MARK: Partial<Record<ScoreLeague, string>> = { NFL: "nfl", NBA: "nba", NHL: "nhl", WNBA: "wnba", MLB: "mlb", MLS: "mls" };
function LeagueMark({ league }: { league: ScoreLeague }) {
  const [ok, setOk] = useState(true); const slug = LEAGUE_MARK[league];
  return slug && ok ? <img className="fc-hlive-league" src={`https://a.espncdn.com/i/teamlogos/leagues/500/${slug}.png`} alt="" draggable={false} onError={() => setOk(false)} /> : null;
}
function ScoreCard({ game, copy }: { game: ScoreGame; copy: boolean }) {
  const live = game.state === "in";
  return <Link className="fc-hlive-card" to="/games/$league/$id" params={{ league: game.league, id: game.eventId }} draggable={false} aria-hidden={copy ? true : undefined} tabIndex={copy ? -1 : undefined} aria-label={`${game.away.name} at ${game.home.name}`}>
    <div className="fc-hlive-top"><LeagueMark league={game.league} /><b>{game.league}</b><em className={live ? "is-live" : ""}>{live ? `LIVE • ${game.detail}` : game.detail}</em></div>
    {[game.away, game.home].map((side, i) => <div className="fc-hlive-row" key={i}>{side.logo ? <img src={side.logo} alt="" draggable={false} /> : <span />}<strong>{side.abbr}</strong><b>{game.state === "pre" ? "–" : side.score}</b></div>)}
    <span className="fc-hlive-play" aria-hidden="true"><Play /></span>
  </Link>;
}

const DRIFT = 34; // px per second, right to left
/** A row that slides left for ever. The position lives outside React, so new scores never restart it; a finger or mouse can take over and it eases back to its drift. */
function ScoreMarquee({ games }: { games: ScoreGame[] }) {
  const view = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const state = useRef({ offset: 0, speed: DRIFT, drift: DRIFT, held: false, moved: false, x: 0, y: 0, lastX: 0, lastT: 0, pointer: -1, loop: 0 });
  useEffect(() => {
    const el = view.current; if (!el) return;
    let swipe = newWheelSwipe();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const wheel = (event: WheelEvent) => {
      if (event.ctrlKey) return; // browser pinch zoom stays with the browser
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? el.clientWidth : 1;
      const dx = event.shiftKey && !event.deltaX ? event.deltaY : event.deltaX;
      const dy = event.shiftKey && !event.deltaX ? 0 : event.deltaY;
      const delta = wheelSwipeStep(swipe, dx * unit, dy * unit);
      clearTimeout(timer);
      timer = setTimeout(() => { swipe = newWheelSwipe(); }, 160);
      if (delta === null) return;
      event.preventDefault();
      state.current.offset += delta; // trackpad travel adds to, never stops, the continuous leftward drift
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => { el.removeEventListener("wheel", wheel); clearTimeout(timer); };
  }, []);
  // Enough copies that the row is always wider than the phone, then the whole set twice for a seamless loop.
  const set = useMemo(() => Array.from({ length: Math.max(1, Math.ceil(5 / games.length)) }, () => games).flat(), [games]);
  useEffect(() => {
    const s = state.current; const el = track.current; if (!el) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const setDrift = () => { s.drift = calm.matches ? 0 : DRIFT; if (!s.held) s.speed = s.drift; };
    setDrift(); calm.addEventListener("change", setDrift);
    let frame = 0; let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(64, now - last) / 1000; last = now;
      s.loop = el.scrollWidth / 2;
      if (!s.held) {
        s.speed += (s.drift - s.speed) * Math.min(1, dt * 2.6); // a flick coasts, then eases back to the steady drift
        s.offset += s.speed * dt;
      }
      if (s.loop > 0) s.offset = ((s.offset % s.loop) + s.loop) % s.loop;
      el.style.transform = `translate3d(${-s.offset}px,0,0)`;
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(frame); calm.removeEventListener("change", setDrift); };
  }, []);
  const down = (e: ReactPointerEvent<HTMLDivElement>) => { const s = state.current; s.held = true; s.moved = false; s.pointer = e.pointerId; s.x = s.lastX = e.clientX; s.y = e.clientY; s.lastT = performance.now(); s.speed = 0; };
  const move = (e: ReactPointerEvent<HTMLDivElement>) => {
    const s = state.current; if (!s.held || e.pointerId !== s.pointer) return;
    if (!s.moved) {
      if (Math.abs(e.clientX - s.x) < 6) return;
      s.moved = true; s.lastX = e.clientX; s.lastT = performance.now();
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* capture is optional */ }
    }
    const now = performance.now(); const dx = e.clientX - s.lastX;
    s.offset -= dx;
    if (now > s.lastT) s.speed = Math.max(-1600, Math.min(1600, .7 * (-dx / ((now - s.lastT) / 1000)) + .3 * s.speed));
    s.lastX = e.clientX; s.lastT = now;
  };
  const up = () => { const s = state.current; if (!s.moved || performance.now() - s.lastT > 90) s.speed = s.moved ? 0 : s.drift; s.held = false; s.pointer = -1; };
  const click = (e: ReactMouseEvent) => { const s = state.current; if (!s.moved) return; s.moved = false; e.preventDefault(); e.stopPropagation(); };
  return <div className="fc-hlive-view" ref={view} role="group" aria-label="Scroll through live scores" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onClickCapture={click}>
    <div className="fc-hlive-track" ref={track}>{[...set, ...set].map((game, i) => <ScoreCard key={`${game.id}-${i}`} game={game} copy={i >= games.length} />)}</div>
  </div>;
}

type Side = { name: string; logo?: string; color?: string };
type NextGame = { league: ScoreLeague; eventId: string; date?: string; home: Side; away: Side; names: string[] };
const hex = (color?: string) => color ? `#${color.replace("#", "")}` : undefined;
function TeamDisc({ side }: { side: Side }) {
  const glow = hex(side.color);
  return <span className="fc-hnext-disc" style={glow ? { ["--fch-team" as string]: glow } : undefined}>{side.logo && <img src={side.logo} alt={side.name} />}</span>;
}

/** The top of Home: heading, 3D carousel, Live Now and Your Next Game. The feed follows it. */
export function FanHomeTop() {
  const p = useFanCirclePreview();
  const interests = useFanInterests() ?? NO_INTERESTS;
  const [games, setGames] = useState<ScoreGame[] | null>(null);
  const [all, setAll] = useState(false);
  const [scheduled, setScheduled] = useState<NextGame | null>(null);
  const [looked, setLooked] = useState(false);
  const [venue, setVenue] = useState("");

  useEffect(() => {
    let on = true;
    const run = () => loadScores().then(g => { if (on) setGames(g); }).catch(() => { if (on) setGames(current => current ?? []); });
    void run(); const timer = setInterval(run, 30000);
    return () => { on = false; clearInterval(timer); };
  }, []);

  const myTeams = useMemo(() => p.followedTeams.map(id => teamById(id)).filter(team => !!team), [p.followedTeams]);
  const teamNames = useMemo(() => myTeams.map(team => team.name), [myTeams]);
  const leagues = useMemo(() => feedLeagues(interests).mine, [interests]);
  const mine = useMemo(() => games ? pickNextGame(games, teamNames, leagues, true) : undefined, [games, teamNames, leagues]);
  const anyGame = useMemo(() => games ? pickNextGame(games, teamNames, leagues, false) : undefined, [games, teamNames, leagues]);
  const hasGames = games !== null;

  // When none of the fan's teams plays today, show the first followed team's next scheduled game.
  const firstTeam = myTeams[0];
  useEffect(() => {
    setScheduled(null); setLooked(false);
    if (!firstTeam || !hasGames || mine) return;
    let on = true; const league = scheduleLeague(firstTeam.sourceUrl);
    if (!league) { setLooked(true); return; }
    loadTeamSchedule(firstTeam.sourceUrl).then(list => {
      const g = nextScheduled(list); if (!on) return;
      if (g) {
        const own: Side = { name: firstTeam.name, logo: firstTeam.logo, color: firstTeam.color };
        const opp: Side = g.opponentLogo ? { name: g.opponent, logo: g.opponentLogo } : { name: g.opponent };
        setScheduled({ league, eventId: g.id, date: g.date, home: g.home ? own : opp, away: g.home ? opp : own, names: [firstTeam.name] });
      }
      setLooked(true);
    }).catch(() => { if (on) setLooked(true); });
    return () => { on = false; };
  }, [firstTeam, hasGames, mine]);

  // The featured matchup leads while the scores feed still lists it as upcoming or live.
  const featured = useMemo(() => games?.find(g => g.league === FEATURED_GAME.league && g.eventId === FEATURED_GAME.eventId && g.state !== "post"), [games]);
  const fromScores = featured ?? mine ?? (!firstTeam || looked ? anyGame : undefined);
  const next: NextGame | null = featured || mine || !scheduled
    ? fromScores ? { league: fromScores.league, eventId: fromScores.eventId, home: fromScores.home, away: fromScores.away, names: [fromScores.home.name, fromScores.away.name], ...(fromScores.date ? { date: fromScores.date } : {}) } : null
    : scheduled;
  const nextKey = next ? `${next.league}/${next.eventId}` : "";
  useEffect(() => {
    setVenue("");
    if (!next) return;
    let on = true;
    loadGame(next.league, next.eventId, 0).then(d => { if (on && d.venue?.name) setVenue(d.venue.name); }).catch(() => undefined);
    return () => { on = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nextKey]);

  const row = useMemo(() => games ? liveNowGames(games, null, all) : [], [games, all]);
  const anyLive = row.some(g => g.state === "in");
  const more = games ? games.length > liveNowGames(games, null).length : false;
  const counts = next ? matchupCounts(next.names) : null;
  const scheduleTeam = counts?.teamIds.find(id => p.followedTeams.includes(id)) ?? counts?.teamIds[0];
  const short = (side: Side) => side.name.split(" ").length > 1 ? nickname(side.name) : side.name;
  const waiting = games === null || (!!firstTeam && !mine && !looked);

  return <div className="fc-home">
    <GlassCarousel />

    <section className="fc-hsec" aria-label="Live scores">
      <div className="fc-hsec-head"><h2>{(anyLive || !games) && <span className="fc-hlive-dot" aria-hidden="true" />}{anyLive || !games ? "Live Now" : "Today’s Games"}</h2>{(more || all) && <button type="button" className="fc-hsec-more" onClick={() => setAll(v => !v)}>{all ? "Live Only" : "See All"}<ChevronRight aria-hidden="true" /></button>}</div>
      {games === null ? <div className="fc-hlive-view"><div className="fc-hlive-track"><div className="fc-hlive-card is-empty" /><div className="fc-hlive-card is-empty" /></div></div>
        : row.length ? <ScoreMarquee games={row} />
        : <p className="fc-hempty">No games today.</p>}
    </section>

    <HomeReservations />

    <section className="fc-hsec" aria-label="Your next game">
      <div className="fc-hsec-head"><h2>Your Next Game</h2>{scheduleTeam ? <Link className="fc-hsec-more" to="/teams/$id" params={{ id: scheduleTeam }} search={{ tab: "Posts" }}>See All Games<ChevronRight aria-hidden="true" /></Link> : <Link className="fc-hsec-more" to="/teams" search={{ q: "", league: "All", following: false }}>See All Games<ChevronRight aria-hidden="true" /></Link>}</div>
      {featured && counts ? <FeaturedGlass>
        <img className="fc-hfeat-art" width={1672} height={941} loading="lazy" src={FEATURED_ART} alt="Miami Hurricanes and Texas Tech Red Raiders players" />
        <img className="fc-hfeat-pop" width={1672} height={352} loading="lazy" src={FEATURED_HEADS} alt="" aria-hidden="true" />
        <div className="fc-hfeat-copy">
          <FeaturedMarks />
          <span className="fc-hnext-league">{playoffRound(featured.note) ? `College Football Playoff · ${playoffRound(featured.note)}` : featured.league}</span>
          <h3 aria-label={matchupTitle(featured)}><FeaturedMatchup game={featured} /></h3>
          <p>{gameTimeET(featured.date)}</p>{venue && <p className="fc-hnext-venue"><MapPin aria-hidden="true" />{venue}</p>}
        </div>
        <ul className="fc-hnext-stats">
          <li title="Shown once fan accounts are connected"><Users aria-hidden="true" /><div><strong>{counts.fansGoing ?? "—"}</strong><small>Fans Going</small></div></li>
          <li><Layers aria-hidden="true" /><div><strong>{counts.circles}</strong><small>Circles</small></div></li>
          <li><Martini aria-hidden="true" /><div><strong>{counts.watchParties}</strong><small>Watch Parties</small></div></li>
        </ul>
        <div className="fc-hnext-actions">
          <Link className="fc-hnext-buy" to="/tickets/$league/$id" params={{ league: featured.league, id: featured.eventId }} search={{}}><Ticket aria-hidden="true" />Buy Tickets</Link>
          <Link className="fc-hnext-circle" to="/tickets/$league/$id/circle" params={{ league: featured.league, id: featured.eventId }} search={{}}><UsersRound aria-hidden="true" />Go With My Circle</Link>
        </div>
      </FeaturedGlass> : next && counts ? <article className="fc-hnext">
        <div className="fc-hnext-top">
          <TeamDisc side={next.home} />
          <div className="fc-hnext-info"><span className="fc-hnext-league">{next.league}</span><h3>{short(next.home)} vs {short(next.away)}</h3><p>{gameWhen(next.date)}</p>{venue && <p className="fc-hnext-venue"><MapPin aria-hidden="true" />{venue}</p>}</div>
          <TeamDisc side={next.away} />
        </div>
        <ul className="fc-hnext-stats">
          <li title="Shown once fan accounts are connected"><Users aria-hidden="true" /><div><strong>{counts.fansGoing ?? "—"}</strong><small>Fans Going</small></div></li>
          <li><Layers aria-hidden="true" /><div><strong>{counts.circles}</strong><small>Circles</small></div></li>
          <li><Martini aria-hidden="true" /><div><strong>{counts.watchParties}</strong><small>Watch Parties</small></div></li>
        </ul>
        <div className="fc-hnext-actions">
          <Link className="fc-hnext-buy" to="/tickets/$league/$id" params={{ league: next.league, id: next.eventId }} search={{}}><Ticket aria-hidden="true" />Buy Tickets</Link>
          <Link className="fc-hnext-circle" to="/games/$league/$id/events" params={{ league: next.league, id: next.eventId }}><UsersRound aria-hidden="true" />Go With My Circle</Link>
        </div>
      </article> : <p className="fc-hempty">{waiting ? "Loading your next game…" : "No upcoming game yet."}</p>}
    </section>
  </div>;
}
