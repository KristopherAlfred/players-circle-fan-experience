import { useEffect, useRef, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { newWheelSwipe, wheelSwipeStep } from "@/lib/fancircle/homeScreen";

const DRIFT = 26; // px per second, right to left

/**
 * A row that slides left for ever, like the Home scores. A finger, mouse drag or two-finger trackpad swipe adds to the
 * drift and it eases back; reduced motion keeps it still. `render(copy)` draws the cards once for real and again as
 * hidden copies so the loop has no seam.
 */
export function DriftRail({ label, count, className = "", trackClassName = "", speed = DRIFT, render }: { label: string; count: number; className?: string; trackClassName?: string; speed?: number; render: (copy: boolean, round: number) => ReactNode }) {
  const view = useRef<HTMLDivElement>(null), track = useRef<HTMLDivElement>(null);
  const wake = useRef(() => {});
  const state = useRef({ offset: 0, speed: DRIFT, drift: DRIFT, held: false, moved: false, vertical: false, x: 0, y: 0, lastX: 0, lastT: 0, pointer: -1, loop: 0 });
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
      event.preventDefault(); state.current.offset += delta; wake.current();
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => { el.removeEventListener("wheel", wheel); clearTimeout(timer); };
  }, []);
  useEffect(() => {
    const s = state.current, el = track.current, viewport = view.current; if (!el || !viewport) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0, last = performance.now(), visible = false;
    const start = () => { if (!frame && visible && !document.hidden) { last = performance.now(); frame = requestAnimationFrame(step); } };
    wake.current = start;
    const setDrift = () => { s.drift = calm.matches ? 0 : speed; if (!s.held) s.speed = s.drift; start(); };
    const step = (now: number) => {
      frame = 0;
      if (!visible || document.hidden) return;
      const dt = Math.min(64, now - last) / 1000; last = now;
      if (!s.held) { s.speed += (s.drift - s.speed) * Math.min(1, dt * 2.6); s.offset += s.speed * dt; }
      if (s.loop > 0) s.offset = ((s.offset % s.loop) + s.loop) % s.loop;
      el.style.transform = `translate3d(${-s.offset}px,0,0)`;
      if (!calm.matches || (!s.held && Math.abs(s.speed) > .1)) frame = requestAnimationFrame(step);
    };
    // Measure only when content changes, rather than forcing layout on every animation frame.
    const resize = new ResizeObserver(() => { s.loop = el.scrollWidth / 2; start(); });
    resize.observe(el);
    const observer = new IntersectionObserver(entries => {
      visible = entries.some(entry => entry.isIntersecting);
      if (visible) start(); else { cancelAnimationFrame(frame); frame = 0; }
    });
    observer.observe(viewport);
    const visibility = () => { if (document.hidden) { cancelAnimationFrame(frame); frame = 0; } else start(); };
    document.addEventListener("visibilitychange", visibility);
    setDrift(); calm.addEventListener("change", setDrift);
    return () => { cancelAnimationFrame(frame); wake.current = () => {}; resize.disconnect(); observer.disconnect(); document.removeEventListener("visibilitychange", visibility); calm.removeEventListener("change", setDrift); };
  }, [count, speed]);
  const down = (e: ReactPointerEvent<HTMLDivElement>) => { if (e.pointerType === "mouse" && e.button !== 0) return; const s = state.current; s.held = true; s.moved = false; s.vertical = false; s.pointer = e.pointerId; s.x = s.lastX = e.clientX; s.y = e.clientY; s.lastT = performance.now(); s.speed = 0; };
  const move = (e: ReactPointerEvent<HTMLDivElement>) => {
    const s = state.current; if (!s.held || s.vertical || e.pointerId !== s.pointer) return;
    if (!s.moved) {
      const dx = Math.abs(e.clientX - s.x), dy = Math.abs(e.clientY - s.y);
      if (Math.max(dx, dy) < 6) return;
      if (dy > dx) { s.vertical = true; s.held = false; s.speed = s.drift; wake.current(); return; }
      s.moved = true;
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* capture is optional */ }
    }
    const now = performance.now(), dx = e.clientX - s.lastX;
    s.offset -= dx;
    if (now > s.lastT) s.speed = Math.max(-1600, Math.min(1600, .7 * (-dx / ((now - s.lastT) / 1000)) + .3 * s.speed));
    s.lastX = e.clientX; s.lastT = now;
    wake.current();
  };
  const up = () => { const s = state.current; if (!s.moved || performance.now() - s.lastT > 90) s.speed = s.moved ? 0 : s.drift; s.held = false; s.pointer = -1; wake.current(); };
  const click = (e: ReactMouseEvent) => { const s = state.current; if (!s.moved) return; s.moved = false; e.preventDefault(); e.stopPropagation(); };
  // Enough rounds that the row is always wider than the phone, then the whole set twice for a seamless loop.
  const rounds = Math.max(1, Math.ceil(5 / Math.max(count, 1)));
  const half = (second: boolean) => Array.from({ length: rounds }, (_, i) => render(second || i > 0, (second ? rounds : 0) + i));
  return <div className={`fc-drift ${className}`} ref={view} role="group" aria-label={label} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onClickCapture={click}>
    <div className={`fc-drift-track ${trackClassName}`} ref={track}>{half(false)}{half(true)}</div>
  </div>;
}
