import { useEffect, useRef, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { newWheelSwipe, wheelSwipeStep } from "@/lib/fancircle/homeScreen";

const DRIFT = 26; // px per second, right to left

/**
 * A row that slides left for ever, like the Home scores. A finger, mouse drag or two-finger trackpad swipe adds to the
 * drift and it eases back; reduced motion keeps it still. `render(copy)` draws the cards once for real and again as
 * hidden copies so the loop has no seam.
 */
export function DriftRail({ label, count, className = "", render }: { label: string; count: number; className?: string; render: (copy: boolean, round: number) => ReactNode }) {
  const view = useRef<HTMLDivElement>(null), track = useRef<HTMLDivElement>(null);
  const state = useRef({ offset: 0, speed: DRIFT, drift: DRIFT, held: false, moved: false, x: 0, lastX: 0, lastT: 0, pointer: -1, loop: 0 });
  useEffect(() => {
    const el = view.current; if (!el) return;
    let swipe = newWheelSwipe(); let timer: ReturnType<typeof setTimeout> | undefined;
    const wheel = (event: WheelEvent) => {
      if (event.ctrlKey) return;
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? el.clientWidth : 1;
      const dx = event.shiftKey && !event.deltaX ? event.deltaY : event.deltaX, dy = event.shiftKey && !event.deltaX ? 0 : event.deltaY;
      const delta = wheelSwipeStep(swipe, dx * unit, dy * unit);
      clearTimeout(timer); timer = setTimeout(() => { swipe = newWheelSwipe(); }, 160);
      if (delta === null) return;
      event.preventDefault(); state.current.offset += delta;
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => { el.removeEventListener("wheel", wheel); clearTimeout(timer); };
  }, []);
  useEffect(() => {
    const s = state.current, el = track.current; if (!el) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const setDrift = () => { s.drift = calm.matches ? 0 : DRIFT; if (!s.held) s.speed = s.drift; };
    setDrift(); calm.addEventListener("change", setDrift);
    let frame = 0, last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(64, now - last) / 1000; last = now;
      s.loop = el.scrollWidth / 2;
      if (!s.held) { s.speed += (s.drift - s.speed) * Math.min(1, dt * 2.6); s.offset += s.speed * dt; }
      if (s.loop > 0) s.offset = ((s.offset % s.loop) + s.loop) % s.loop;
      el.style.transform = `translate3d(${-s.offset}px,0,0)`;
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(frame); calm.removeEventListener("change", setDrift); };
  }, []);
  const down = (e: ReactPointerEvent<HTMLDivElement>) => { const s = state.current; s.held = true; s.moved = false; s.pointer = e.pointerId; s.x = s.lastX = e.clientX; s.lastT = performance.now(); s.speed = 0; };
  const move = (e: ReactPointerEvent<HTMLDivElement>) => {
    const s = state.current; if (!s.held || e.pointerId !== s.pointer) return;
    if (!s.moved) {
      if (Math.abs(e.clientX - s.x) < 6) return;
      s.moved = true; s.lastX = e.clientX; s.lastT = performance.now();
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* capture is optional */ }
    }
    const now = performance.now(), dx = e.clientX - s.lastX;
    s.offset -= dx;
    if (now > s.lastT) s.speed = Math.max(-1600, Math.min(1600, .7 * (-dx / ((now - s.lastT) / 1000)) + .3 * s.speed));
    s.lastX = e.clientX; s.lastT = now;
  };
  const up = () => { const s = state.current; if (!s.moved || performance.now() - s.lastT > 90) s.speed = s.moved ? 0 : s.drift; s.held = false; s.pointer = -1; };
  const click = (e: ReactMouseEvent) => { const s = state.current; if (!s.moved) return; s.moved = false; e.preventDefault(); e.stopPropagation(); };
  // Enough rounds that the row is always wider than the phone, then the whole set twice for a seamless loop.
  const rounds = Math.max(1, Math.ceil(5 / Math.max(count, 1)));
  const half = (second: boolean) => Array.from({ length: rounds }, (_, i) => render(second || i > 0, (second ? rounds : 0) + i));
  return <div className={`fc-drift ${className}`} ref={view} role="group" aria-label={label} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onClickCapture={click}>
    <div className="fc-drift-track" ref={track}>{half(false)}{half(true)}</div>
  </div>;
}
