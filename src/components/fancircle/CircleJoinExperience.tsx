import { lazy, Suspense, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { createPortal } from "react-dom";
import { ClientOnly } from "@tanstack/react-router";
import { animate, motion, useMotionValue, useReducedMotion, type MotionStyle } from "motion/react";
import { ArrowUp } from "lucide-react";
import { previewCircleById } from "@/lib/fancircle/teamContent";
import { TEAM_PROFILES } from "@/lib/fancircle/teamCatalog";
import { SAMPLE_FANS } from "@/lib/fancircle/fanDirectory";
import { joinSwipeCommits, joinSwipeProgress, registerJoinStage } from "@/lib/fancircle/circleJoin";
import type { JoinVisualSignal } from "@/lib/fancircle/circleJoinPhysics";
import { useFanCirclePreview } from "./PreviewContext";

const CircleJoinScene = lazy(() => import("./CircleJoinScene"));

/** The recording's interaction on the real profile: a refractive dome follows the finger, then a physics burst confirms the preview join. */
export function CircleJoinExperience({ id, joined, onJoin }: { id: string; joined: boolean; onJoin: () => void }) {
  const preview = useFanCirclePreview();
  const circle = previewCircleById(id, preview.createdCircles);
  const [phase, setPhase] = useState<JoinVisualSignal["phase"]>(joined ? "done" : "rest");
  const [dragging, setDragging] = useState(false);
  const [host, setHost] = useState<Element | null>(null);
  const reduced = useReducedMotion();
  const progress = useMotionValue(0);
  const lensX = useMotionValue(0);
  const stage = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const committed = useRef(joined);
  const gesture = useRef({ startX: 0, startY: 0, lastY: 0, time: 0, velocity: 0, tap: false });
  const signal = useRef<JoinVisualSignal>({ phase: joined ? "done" : "rest", progress: 0, lensX: 0, velocity: 0, dragging: false, burstId: 0 });
  const name = circle?.name ?? "this circle";
  const spring = reduced ? { duration: 0 } : { type: "spring" as const, stiffness: 170, damping: 27 };
  const images = useMemo(() => {
    const teams = (circle?.teamIds ?? []).flatMap(teamId => {
      const team = TEAM_PROFILES.find(item => item.id === teamId);
      return team?.logo ? [{ url: team.logo, contain: true }] : [];
    });
    const fans = SAMPLE_FANS.flatMap(fan => fan.avatar ? [{ url: fan.avatar, contain: false }] : []);
    const cover = circle?.image ? [{ url: circle.image, contain: false }] : [];
    return [...teams, ...fans, ...cover].filter((image, index, all) => all.findIndex(other => other.url === image.url) === index);
  }, [circle]);

  const finish = useRef(() => {});
  finish.current = () => {
    timers.current.forEach(window.clearTimeout);
    setPhase("leaving");
    timers.current = [window.setTimeout(() => setPhase("done"), reduced ? 0 : 520)];
  };
  const commit = useRef(() => {});
  commit.current = () => {
    if (phase !== "rest" || committed.current) return;
    committed.current = true;
    progress.stop();
    lensX.stop();
    // The preview callback is the current confirmation boundary. A rejected future backend join must not start the celebration.
    onJoin();
    if (navigator.vibrate) navigator.vibrate(18);
    signal.current.phase = "burst";
    signal.current.dragging = false;
    signal.current.velocity = gesture.current.velocity;
    signal.current.burstId += 1;
    setDragging(false);
    setPhase("burst");
    animate(progress, 1, spring);
    animate(lensX, 0, spring);
    timers.current = [window.setTimeout(() => finish.current(), reduced ? 1200 : 4000)];
  };
  const rest = () => {
    signal.current.dragging = false;
    signal.current.velocity = 0;
    animate(progress, 0, spring);
    animate(lensX, 0, spring);
  };

  useEffect(() => () => timers.current.forEach(window.clearTimeout), []);
  useEffect(() => progress.on("change", value => { signal.current.progress = value; }), [progress]);
  useEffect(() => lensX.on("change", value => { signal.current.lensX = value; }), [lensX]);
  useEffect(() => { signal.current.phase = phase; }, [phase]);
  // Leaving the circle later restores the interactive dome without replaying the burst.
  useEffect(() => {
    if (!joined && phase === "done") {
      committed.current = false;
      progress.set(0);
      lensX.set(0);
      signal.current.phase = "rest";
      signal.current.progress = 0;
      signal.current.lensX = 0;
      setPhase("rest");
    }
  }, [joined, phase, progress, lensX]);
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
    progress.stop();
    lensX.stop();
    gesture.current = { startX: event.clientX, startY: event.clientY, lastY: event.clientY, time: performance.now(), velocity: 0, tap: Boolean(event.target.closest(".fc-join-swipe")) };
    signal.current.dragging = true;
    signal.current.velocity = 0;
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
  };
  const move = (event: ReactPointerEvent<HTMLElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const g = gesture.current;
    const now = performance.now();
    g.velocity = (g.lastY - event.clientY) / Math.max(1, now - g.time);
    signal.current.velocity = g.velocity;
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

  return <>{anchor}{createPortal(<motion.div ref={stage} className={`fc-join-experience${active ? " is-active" : ""}${phase !== "rest" ? " is-burst" : ""}${phase === "leaving" ? " is-leaving" : ""}`} role="region" aria-label={`Join ${name}`}
    style={{ "--p": progress } as unknown as MotionStyle}>
    <ClientOnly fallback={null}>
      <Suspense fallback={null}><CircleJoinScene signal={signal} images={images} reduced={Boolean(reduced)} /></Suspense>
    </ClientOnly>

    {phase !== "rest" && <div className="fc-join-details-copy" role="status"><h2>You’re in the Circle.</h2><h3>{name}</h3></div>}

    <div className="fc-join-dome" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { setDragging(false); rest(); }}>
      <button type="button" className="fc-join-swipe" aria-label={`Swipe up to join ${name}`} tabIndex={phase !== "rest" ? -1 : 0} onClick={() => commit.current()}>
        <ArrowUp aria-hidden="true" /><span>Swipe up to join</span>
      </button>
    </div>
  </motion.div>, host)}</>;
}
