import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ArrowUp, Check, Users, X } from "lucide-react";
import { previewCircleById } from "@/lib/fancircle/teamContent";
import { TEAM_PROFILES } from "@/lib/fancircle/teamCatalog";
import { SAMPLE_FANS, fanInitials } from "@/lib/fancircle/fanDirectory";
import { joinSwipeCommits, joinSwipeProgress } from "@/lib/fancircle/circleJoin";
import { useFanCirclePreview } from "./PreviewContext";

const BUBBLES = [
  { x: 12, y: 44, size: 42 }, { x: 30, y: 20, size: 32 }, { x: 49, y: 42, size: 54 },
  { x: 70, y: 18, size: 38 }, { x: 88, y: 54, size: 46 }, { x: 20, y: 116, size: 52 },
  { x: 41, y: 103, size: 36 }, { x: 65, y: 112, size: 58 }, { x: 84, y: 137, size: 30 },
  { x: 8, y: 184, size: 32 }, { x: 34, y: 176, size: 48 }, { x: 76, y: 196, size: 40 },
] as const;

/** The reference's two-screen, swipe-up welcome, adapted to a free FanCircle community preview. */
export function CircleJoinExperience({ id, onClose, onJoin }: { id: string; onClose: () => void; onJoin: () => void }) {
  const p = useFanCirclePreview();
  const circle = previewCircleById(id, p.createdCircles);
  const [revealed, setRevealed] = useState(false);
  const [drag, setDrag] = useState<number | null>(null);
  const reduced = useReducedMotion();
  const dialog = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  const gesture = useRef({ start: 0, last: 0, time: 0, velocity: 0, moved: false, tap: false });
  const name = circle?.name ?? "this circle";
  const teams = (circle?.teamIds ?? []).flatMap(teamId => {
    const team = TEAM_PROFILES.find(item => item.id === teamId);
    return team ? [team] : [];
  });

  useEffect(() => {
    const previous = document.activeElement;
    dialog.current?.focus();
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.stopPropagation(); close.current(); }
      if (event.key === "ArrowUp" || event.key === "PageUp") { event.preventDefault(); setRevealed(true); }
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
    if (revealed || event.button !== 0) return;
    gesture.current = { start: event.clientY, last: event.clientY, time: performance.now(), velocity: 0, moved: false, tap: event.target instanceof Element && Boolean(event.target.closest(".fc-join-swipe")) };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const move = (event: ReactPointerEvent<HTMLElement>) => {
    if (revealed || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const now = performance.now();
    const elapsed = Math.max(1, now - gesture.current.time);
    gesture.current.velocity = (gesture.current.last - event.clientY) / elapsed;
    gesture.current.last = event.clientY;
    gesture.current.time = now;
    gesture.current.moved ||= Math.abs(event.clientY - gesture.current.start) > 6;
    setDrag(joinSwipeProgress(gesture.current.start, event.clientY));
  };
  const up = (event: ReactPointerEvent<HTMLElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const distance = gesture.current.start - event.clientY;
    setRevealed((gesture.current.tap && Math.abs(distance) <= 6) || joinSwipeCommits(distance, gesture.current.velocity));
    setDrag(null);
    event.currentTarget.releasePointerCapture(event.pointerId);
  };
  const progress = drag ?? (revealed ? 1 : 0);

  return <div ref={dialog} className="fc-join-experience" role="dialog" aria-modal="true" aria-label={`Join ${name}`} tabIndex={-1} onWheel={event => { if (!revealed && event.deltaY > 12) setRevealed(true); }}>
    <button type="button" className="fc-join-close" aria-label="Close join circle" onClick={onClose}><X size={18} /></button>
    <div className={`fc-join-track${drag !== null ? " is-dragging" : ""}`} style={{ "--fc-join-progress": progress } as CSSProperties}>
      <section className="fc-join-panel fc-join-opening" aria-hidden={revealed} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} onClickCapture={event => { if (gesture.current.moved) { event.preventDefault(); event.stopPropagation(); gesture.current.moved = false; } }}>
        <div className="fc-join-opening-copy">
          <span className="fc-join-kicker"><Users size={14} />FANCIRCLE COMMUNITIES</span>
          <h2>A new era of<br />fandom is here.</h2>
          <p>Your team. Your people. Your circle.</p>
        </div>
        <div className="fc-join-orb-wrap" aria-hidden="true">
          <i className="fc-join-orbit is-one" /><i className="fc-join-orbit is-two" />
          <div className="fc-join-orb">{circle?.image && <img src={circle.image} alt="" />}<span><Users size={28} /></span></div>
        </div>
        <button type="button" className="fc-join-swipe" tabIndex={revealed ? -1 : 0} onClick={() => setRevealed(true)}><span><ArrowUp size={17} /></span>Swipe up to continue</button>
      </section>

      <section className="fc-join-panel fc-join-details" aria-hidden={!revealed}>
        <div className="fc-join-bubbles" aria-hidden="true">
          {BUBBLES.map((bubble, index) => {
            const fan = SAMPLE_FANS[index % SAMPLE_FANS.length];
            const team = teams.length && index % 3 === 0 ? teams[index % teams.length] : undefined;
            return <motion.span key={index} className={`fc-join-bubble${team ? " is-team" : ""}`} style={{ left: `${bubble.x}%`, top: bubble.y, width: bubble.size, height: bubble.size }} initial={false} animate={revealed ? { opacity: 1, scale: 1, y: 0 } : { opacity: 0, scale: .35, y: 170 }} transition={{ duration: reduced ? 0 : .72, delay: reduced ? 0 : index * .035, ease: [.2, .85, .25, 1] }}>
              <span className="fc-join-bubble-core" style={{ animationDelay: `${index * -.37}s` }}>{team?.logo ? <img src={team.logo} alt="" /> : fan?.avatar ? <img src={fan.avatar} alt="" /> : <b>{fanInitials(fan?.name ?? "Fan")}</b>}</span>
            </motion.span>;
          })}
          <motion.span className="fc-join-bubble fc-join-bubble-main" initial={false} animate={revealed ? { opacity: 1, scale: 1, y: 0 } : { opacity: 0, scale: .4, y: 180 }} transition={{ duration: reduced ? 0 : .85, delay: reduced ? 0 : .08, ease: [.2, .85, .25, 1] }}><span className="fc-join-bubble-core">{circle?.image ? <img src={circle.image} alt="" /> : <Users />}</span></motion.span>
        </div>
        <motion.div className="fc-join-details-copy" initial={false} animate={revealed ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }} transition={{ duration: reduced ? 0 : .5, delay: reduced ? 0 : .2 }}>
          <span className="fc-join-kicker">{circle?.category ?? "Free fan community"}</span>
          <h2>Meet your circle.</h2>
          <h3>{name}</h3>
          <p>Talk games, find watch parties and share every moment together.</p>
        </motion.div>
        <div className="fc-join-actions">
          <button type="button" className="fc-join-primary" tabIndex={revealed ? 0 : -1} onClick={onJoin}><Check size={17} />Join {name}</button>
          <button type="button" className="fc-join-later" tabIndex={revealed ? 0 : -1} onClick={onClose}>Maybe later</button>
          <small>Free community · session-only preview</small>
        </div>
      </section>
    </div>
  </div>;
}
