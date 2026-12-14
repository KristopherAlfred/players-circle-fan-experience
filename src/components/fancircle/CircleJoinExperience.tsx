import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { createPortal } from "react-dom";
import { animate, motion, useMotionValue, useReducedMotion, type MotionStyle } from "motion/react";
import { Users } from "lucide-react";
import { previewCircleById } from "@/lib/fancircle/teamContent";
import { TEAM_PROFILES } from "@/lib/fancircle/teamCatalog";
import { SAMPLE_FANS, fanInitials } from "@/lib/fancircle/fanDirectory";
import { joinSwipeCommits, joinSwipeProgress, registerJoinStage } from "@/lib/fancircle/circleJoin";
import { useFanCirclePreview } from "./PreviewContext";

/** Where each bubble comes to rest, pressed against the top like balloons: x in % of the width, y and size in px. */
const BUBBLES = [
  { x: 5, y: -16, size: 54 }, { x: 21, y: -6, size: 66 }, { x: 38, y: -20, size: 58 }, { x: 62, y: -18, size: 62 },
  { x: 79, y: -8, size: 68 }, { x: 95, y: -14, size: 52 }, { x: 11, y: 44, size: 46 }, { x: 28, y: 56, size: 54 },
  { x: 72, y: 54, size: 50 }, { x: 89, y: 46, size: 44 }, { x: 19, y: 104, size: 30 }, { x: 36, y: 122, size: 38 },
  { x: 64, y: 124, size: 34 }, { x: 82, y: 102, size: 28 }, { x: 6, y: 96, size: 22 }, { x: 50, y: 146, size: 24 },
  { x: 50, y: 34, size: 88 },
] as const;
const MAIN = BUBBLES.length - 1;
/** Share of the screen height where the lens comes to rest and bursts; matches 47cqh in the styles. */
const BURST_AT = .47;

/**
 * The swipe-up join on a circle's own page: a liquid-glass dome rests at the bottom of the profile, a lens lifts out of
 * it under the finger, and letting go joins at once while bubbles burst out of the lens and gather along the top.
 * `--p` (0 resting, 1 joined) drives every layer. Nothing here joins except a committed swipe or the dome's button.
 */
export function CircleJoinExperience({ id, joined, onJoin }: { id: string; joined: boolean; onJoin: () => void }) {
  const preview = useFanCirclePreview();
  const circle = previewCircleById(id, preview.createdCircles);
  const [phase, setPhase] = useState<"rest" | "burst" | "leaving" | "done">(joined ? "done" : "rest");
  const [dragging, setDragging] = useState(false);
  const [host, setHost] = useState<Element | null>(null);
  const [size, setSize] = useState({ w: 372, h: 760 });
  const reduced = useReducedMotion();
  const progress = useMotionValue(0);
  const lensX = useMotionValue(0);
  const stage = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const joinedAt = useRef(0);
  const gesture = useRef({ startX: 0, startY: 0, lastY: 0, time: 0, velocity: 0, tap: false });
  const name = circle?.name ?? "this circle";
  const teams = (circle?.teamIds ?? []).flatMap(teamId => {
    const team = TEAM_PROFILES.find(item => item.id === teamId);
    return team ? [team] : [];
  });
  const spring = reduced ? { duration: 0 } : { type: "spring" as const, stiffness: 170, damping: 27 };

  const finish = useRef(() => {});
  finish.current = () => {
    timers.current.forEach(window.clearTimeout);
    setPhase("leaving");
    timers.current = [window.setTimeout(() => setPhase("done"), reduced ? 0 : 520)];
  };
  const commit = useRef(() => {});
  commit.current = () => {
    if (phase !== "rest") return;
    const box = stage.current?.getBoundingClientRect();
    if (box?.width && box.height) setSize({ w: box.width, h: box.height });
    setPhase("burst");
    joinedAt.current = performance.now();
    onJoin();
    animate(progress, 1, spring);
    animate(lensX, 0, spring);
    timers.current = [window.setTimeout(() => finish.current(), reduced ? 1400 : 2900)];
  };
  const rest = () => { animate(progress, 0, spring); animate(lensX, 0, spring); };

  useEffect(() => () => timers.current.forEach(window.clearTimeout), []);
  // Leaving the circle later brings the dome back.
  useEffect(() => { if (!joined && phase === "done") { progress.set(0); setPhase("rest"); } }, [joined, phase, progress]);
  // A Join button on this page plays the same swipe.
  useEffect(() => registerJoinStage(id, () => commit.current()), [id]);

  const active = dragging || phase === "burst" || phase === "leaving";
  useEffect(() => {
    if (!active) return;
    const scroller = stage.current?.closest(".fc-app")?.querySelector<HTMLElement>(".fc-layout");
    if (!scroller) return;
    const overflow = scroller.style.overflow;
    scroller.style.overflow = "hidden";
    return () => { scroller.style.overflow = overflow; };
  }, [active]);

  const down = (event: ReactPointerEvent<HTMLElement>) => {
    if (phase !== "rest" || event.button !== 0 || !(event.target instanceof Element)) return;
    gesture.current = { startX: event.clientX, startY: event.clientY, lastY: event.clientY, time: performance.now(), velocity: 0, tap: Boolean(event.target.closest(".fc-join-swipe")) };
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
  };
  const move = (event: ReactPointerEvent<HTMLElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const g = gesture.current;
    const now = performance.now();
    g.velocity = (g.lastY - event.clientY) / Math.max(1, now - g.time);
    g.lastY = event.clientY;
    g.time = now;
    progress.set(joinSwipeProgress(g.startY, event.clientY));
    lensX.set(Math.max(-44, Math.min(44, (event.clientX - g.startX) * .45)));
  };
  const up = (event: ReactPointerEvent<HTMLElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const g = gesture.current;
    const distance = g.startY - event.clientY;
    event.currentTarget.releasePointerCapture(event.pointerId);
    setDragging(false);
    if ((g.tap && Math.abs(distance) <= 6) || joinSwipeCommits(distance, g.velocity)) commit.current();
    else rest();
  };

  const anchor = <span hidden ref={node => { if (node) setHost(node.closest(".fc-app") ?? document.body); }} />;
  if (phase === "done" || !host) return anchor;
  const burst = phase !== "rest";
  const cx = size.w / 2;
  const cy = size.h * BURST_AT;

  return <>{anchor}{createPortal(<motion.div ref={stage} className={`fc-join-experience${active ? " is-active" : ""}${burst ? " is-burst" : ""}${phase === "leaving" ? " is-leaving" : ""}`} role="region" aria-label={`Join ${name}`}
    style={{ "--p": progress, "--lx": lensX } as unknown as MotionStyle} onClick={() => { /* the swipe's own release also clicks; only a later tap skips ahead */ if (phase === "burst" && performance.now() - joinedAt.current > 900) finish.current(); }}>
    <div className="fc-join-bubbles" aria-hidden="true">
      {BUBBLES.map((bubble, index) => {
        const fan = SAMPLE_FANS[index % SAMPLE_FANS.length];
        const main = index === MAIN;
        const orb = !main && index % 4 === 2;
        const team = !main && !orb && teams.length && index % 3 === 0 ? teams[index % teams.length] : undefined;
        // Each bubble starts inside the lens, is thrown outward, then floats up to its place at the top.
        const fromX = cx - size.w * bubble.x / 100;
        const fromY = cy - bubble.y - bubble.size / 2;
        const angle = index * 2.4;
        const reach = 64 + (index * 37) % 74;
        const flight = reduced ? { x: 0, y: 0, scale: 1, opacity: 1 } : { x: [fromX, fromX + Math.cos(angle) * reach, 0], y: [fromY, fromY + Math.sin(angle) * reach * .8, 0], scale: [.1, 1.1, 1], opacity: [0, 1, 1] };
        return <motion.span key={index} className={`fc-join-bubble${main ? " is-main" : ""}${team ? " is-team" : ""}${orb ? " is-orb" : ""}`} style={{ left: `${bubble.x}%`, top: bubble.y, width: bubble.size, height: bubble.size, marginLeft: bubble.size / -2 }} initial={false}
          animate={burst ? flight : { x: fromX, y: fromY, scale: .1, opacity: 0 }}
          transition={burst && !reduced ? { duration: 1.75, times: [0, .22, 1], ease: ["easeOut", "easeInOut"], delay: .34 + index * .014 } : { duration: 0 }}>
          <span className="fc-join-bubble-core" style={{ animationDelay: `${index * -.37}s` }}>{main ? (circle?.image ? <img src={circle.image} alt="" /> : <Users />) : orb ? null : team?.logo ? <img src={team.logo} alt="" /> : fan?.avatar ? <img src={fan.avatar} alt="" /> : <b>{fanInitials(fan?.name ?? "Fan")}</b>}</span>
        </motion.span>;
      })}
    </div>

    <div className="fc-join-details-copy" role="status">{burst && <><h2>You’re <em>in.</em></h2><h3>Welcome to {name}</h3></>}</div>

    <div className="fc-join-dome" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { setDragging(false); rest(); }}>
      <button type="button" className="fc-join-swipe" aria-label={`Swipe up to join ${name}`} tabIndex={burst ? -1 : 0} onClick={() => commit.current()}>Swipe up to join</button>
    </div>
    <div className="fc-join-lens" aria-hidden="true"><span>You’re <em>in.</em></span><i /></div>
    <i className="fc-join-pop" aria-hidden="true" />
  </motion.div>, host)}</>;
}
