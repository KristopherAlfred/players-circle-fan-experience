import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { animate, motion, useMotionValue, useReducedMotion, type MotionStyle } from "motion/react";
import { Users, X } from "lucide-react";
import { previewCircleById } from "@/lib/fancircle/teamContent";
import { TEAM_PROFILES } from "@/lib/fancircle/teamCatalog";
import { SAMPLE_FANS, fanInitials } from "@/lib/fancircle/fanDirectory";
import { joinSwipeCommits, joinSwipeProgress } from "@/lib/fancircle/circleJoin";
import { useFanCirclePreview } from "./PreviewContext";

/** Where each bubble comes to rest, pressed against the top like balloons: x in % of the width, y and size in px. */
const BUBBLES = [
  { x: 5, y: -16, size: 54 }, { x: 21, y: -6, size: 66 }, { x: 38, y: -20, size: 58 }, { x: 62, y: -18, size: 62 },
  { x: 79, y: -8, size: 68 }, { x: 95, y: -14, size: 52 }, { x: 11, y: 44, size: 46 }, { x: 28, y: 56, size: 54 },
  { x: 72, y: 54, size: 50 }, { x: 89, y: 46, size: 44 }, { x: 19, y: 104, size: 30 }, { x: 36, y: 122, size: 38 },
  { x: 64, y: 124, size: 34 }, { x: 82, y: 102, size: 28 }, { x: 6, y: 96, size: 22 }, { x: 50, y: 146, size: 24 },
] as const;

/**
 * The reference's swipe-up welcome on one stage: a glass lens lifts out of the dome, follows the finger and
 * magnifies the next title, then dissolves into the circle's details. `--p` (0 opening, 1 details) drives every layer.
 */
export function CircleJoinExperience({ id, onClose, onJoin }: { id: string; onClose: () => void; onJoin: () => void }) {
  const preview = useFanCirclePreview();
  const circle = previewCircleById(id, preview.createdCircles);
  const [revealed, setRevealed] = useState(false);
  const [dragging, setDragging] = useState(false);
  const reduced = useReducedMotion();
  const progress = useMotionValue(0);
  const lensX = useMotionValue(0);
  const dialog = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  const gesture = useRef({ startX: 0, startY: 0, lastY: 0, time: 0, velocity: 0, moved: false, tap: false, from: 0 });
  const name = circle?.name ?? "this circle";
  const teams = (circle?.teamIds ?? []).flatMap(teamId => {
    const team = TEAM_PROFILES.find(item => item.id === teamId);
    return team ? [team] : [];
  });

  const settle = useRef((_to: 0 | 1) => {});
  settle.current = to => {
    setRevealed(to === 1);
    const spring = reduced ? { duration: 0 } : { type: "spring" as const, stiffness: 170, damping: 27 };
    animate(progress, to, spring);
    animate(lensX, 0, spring);
  };

  useEffect(() => {
    const previous = document.activeElement;
    dialog.current?.focus();
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.stopPropagation(); close.current(); }
      if (event.key === "ArrowUp" || event.key === "PageUp") { event.preventDefault(); settle.current(1); }
      if (event.key === "ArrowDown" || event.key === "PageDown") { event.preventDefault(); settle.current(0); }
    };
    window.addEventListener("keydown", key, true);
    return () => {
      window.removeEventListener("keydown", key, true);
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, []);

  useEffect(() => {
    const scroller = dialog.current?.closest(".fc-app")?.querySelector<HTMLElement>(".fc-layout");
    if (!scroller) return;
    const overflow = scroller.style.overflow;
    scroller.style.overflow = "hidden";
    return () => { scroller.style.overflow = overflow; };
  }, []);

  const down = (event: ReactPointerEvent<HTMLElement>) => {
    gesture.current.moved = false; // a touch swipe ends without a click, so never let it swallow the next tap
    if (event.button !== 0 || !(event.target instanceof Element)) return;
    const control = event.target.closest("button");
    const tap = Boolean(control?.classList.contains("fc-join-swipe"));
    if (control && !tap) return;
    gesture.current = { startX: event.clientX, startY: event.clientY, lastY: event.clientY, time: performance.now(), velocity: 0, moved: false, tap, from: revealed ? 1 : 0 };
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
    g.moved ||= Math.abs(event.clientY - g.startY) > 6;
    // Up from the dome opens; down from the details pulls the lens back to the dome.
    progress.set(g.from ? 1 - joinSwipeProgress(event.clientY, g.startY) : joinSwipeProgress(g.startY, event.clientY));
    lensX.set(Math.max(-44, Math.min(44, (event.clientX - g.startX) * .45)));
  };
  const up = (event: ReactPointerEvent<HTMLElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const g = gesture.current;
    const distance = g.startY - event.clientY;
    event.currentTarget.releasePointerCapture(event.pointerId);
    setDragging(false);
    if (g.from) settle.current(joinSwipeCommits(-distance, -g.velocity) ? 0 : 1);
    else settle.current((g.tap && Math.abs(distance) <= 6) || joinSwipeCommits(distance, g.velocity) ? 1 : 0);
  };
  const cancel = () => { setDragging(false); settle.current(gesture.current.from ? 1 : 0); };

  return <motion.div ref={dialog} className={`fc-join-experience${dragging ? " is-dragging" : ""}${revealed ? " is-revealed" : ""}`} role="dialog" aria-modal="true" aria-label={`Join ${name}`} tabIndex={-1}
    style={{ "--p": progress, "--lx": lensX } as unknown as MotionStyle}
    onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel}
    onClickCapture={event => { if (gesture.current.moved) { event.preventDefault(); event.stopPropagation(); gesture.current.moved = false; } }}
    onWheel={event => { if (!revealed && event.deltaY > 12) settle.current(1); else if (revealed && event.deltaY < -12) settle.current(0); }}>
    <button type="button" className="fc-join-close" aria-label="Close join circle" onClick={onClose}><X size={17} /></button>

    <div className="fc-join-opening-copy" aria-hidden={revealed}><h2>A new era of<br />fandom is here.</h2></div>

    <div className="fc-join-bubbles" aria-hidden="true">
      {BUBBLES.map((bubble, index) => {
        const fan = SAMPLE_FANS[index % SAMPLE_FANS.length];
        const orb = index % 4 === 2;
        const team = !orb && teams.length && index % 3 === 0 ? teams[index % teams.length] : undefined;
        return <motion.span key={index} className={`fc-join-bubble${team ? " is-team" : ""}${orb ? " is-orb" : ""}`} style={{ left: `${bubble.x}%`, top: bubble.y, width: bubble.size, height: bubble.size, marginLeft: bubble.size / -2 }} initial={false} animate={revealed ? { opacity: 1, scale: 1, y: 0 } : { opacity: 0, scale: .2, y: 300 - bubble.y }} transition={{ duration: reduced ? 0 : revealed ? 1.15 : .3, delay: reduced || !revealed ? 0 : .18 + index * .05, ease: [.16, .84, .3, 1] }}>
          <span className="fc-join-bubble-core" style={{ animationDelay: `${index * -.37}s` }}>{orb ? null : team?.logo ? <img src={team.logo} alt="" /> : fan?.avatar ? <img src={fan.avatar} alt="" /> : <b>{fanInitials(fan?.name ?? "Fan")}</b>}</span>
        </motion.span>;
      })}
      <motion.span className="fc-join-bubble fc-join-bubble-main" initial={false} animate={revealed ? { opacity: 1, scale: 1, y: 0 } : { opacity: 0, scale: .2, y: 260 }} transition={{ duration: reduced ? 0 : revealed ? 1.1 : .3, delay: reduced || !revealed ? 0 : .12, ease: [.16, .84, .3, 1] }}><span className="fc-join-bubble-core">{circle?.image ? <img src={circle.image} alt="" /> : <Users />}</span></motion.span>
    </div>

    <div className="fc-join-details-copy" aria-hidden={!revealed}>
      <h2>Meet <em>your circle.</em></h2>
      <h3>{name}</h3>
      <p>Talk games, find watch parties and share every moment together.</p>
    </div>

    <div className="fc-join-dome">
      <button type="button" className="fc-join-swipe" aria-label="Swipe up to enter" tabIndex={revealed ? -1 : 0} onClick={() => settle.current(1)}>Swipe up to enter</button>
    </div>
    <div className="fc-join-lens" aria-hidden="true"><span>Meet <em>your circle.</em></span><i /></div>

    <div className="fc-join-actions" aria-hidden={!revealed}>
      <button type="button" className="fc-join-primary" tabIndex={revealed ? 0 : -1} onClick={onJoin}>Join {name}</button>
      <button type="button" className="fc-join-later" tabIndex={revealed ? 0 : -1} onClick={onClose}>Maybe later</button>
      <small>Free community · session-only preview</small>
    </div>
  </motion.div>;
}
