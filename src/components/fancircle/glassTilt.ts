import { useEffect } from "react";

/** Every card that gets the shared glass hover: lift, mouse-following tilt and a moving reflection. */
const CARDS = [
  ".fc-restaurant-card", ".fc-reference-event", ".fc-tix-venue-card", ".fc-tix-games a", ".fc-hlive-card", ".fc-hnext",
  ".fc-watch-card", ".fc-featured-event", ".fc-cinematic-poster", ".fc-exclusive-card", ".fc-team-tile", ".fc-group-row",
  ".fc-gameday-card", ".fc-discovery-row", ".fc-memory-card", ".fc-reward-card", ".fc-ig-tile", ".fc-profile-tile", ".fc-feed-event", ".fc-team-row",
  ".fc-disc-feature", ".fc-disc-watch", ".fc-dx-party", ".fc-disc-event", ".fc-dx-slide", ".fc-dx-tile", ".fc-dx-game", ".fc-dx-venue", ".fc-w2w-game", ".fc-w2w-top", ".fc-w2w-row", ".fc-w2w-host", ".fc-w2w-panel",
  ".fc-pf-card", ".fc-pf-stat", ".fc-pf-link", ".fc-resv", ".fc-dl-card", ".fc-dl-pass",
].join(",");
/** Cards that already run their own tilt. */
const OWN_TILT = ".fc-h3d, .fc-hfeat-host, .fc-tix-tilt, .fc-tix-sport-tile";
/** Cards that already draw their own hover reflection. */
const OWN_SHEEN = ".fc-hlive-card";
const REACH = 6;

/** Small cards tilt further than wide ones, so a full-width row never swings wildly. */
export const tiltRange = (width: number) => Math.min(8, Math.max(2.5, 1400 / Math.max(width, 1)));

/** Where the pointer sits on the card (0–1) and the tilt that follows it. */
export function tiltFor(box: { left: number; top: number; width: number; height: number }, x: number, y: number) {
  const px = Math.min(1, Math.max(0, (x - box.left) / Math.max(box.width, 1)));
  const py = Math.min(1, Math.max(0, (y - box.top) / Math.max(box.height, 1)));
  const max = tiltRange(box.width);
  return { px, py, rx: (0.5 - py) * 2 * max, ry: (px - 0.5) * 2 * max };
}

/**
 * One pointer watcher for the whole FanCircle shell. It follows the pointer each frame rather than relying on
 * hover events, so cards in drifting rails hand over cleanly and a tilted card never flickers at its own edge.
 */
export function useGlassTilt() {
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let card: HTMLElement | null = null, sheen: HTMLElement | null = null;
    let x = -1, y = -1, frame = 0, held = false, scrolling = false;
    let bounds: DOMRect | null = null;
    const cleanups = new Set<ReturnType<typeof setTimeout>>();

    const release = () => {
      if (!card) return;
      const c = card, s = sheen; card = null; sheen = null; bounds = null;
      c.setAttribute("data-fc-tilt", "off"); s?.classList.add("is-leaving");
      const timer = setTimeout(() => {
        cleanups.delete(timer);
        s?.remove();
        if (c.getAttribute("data-fc-tilt") !== "off") return;
        c.removeAttribute("data-fc-tilt"); c.removeAttribute("data-fc-tilt-static");
        for (const name of ["--fc-tilt-x", "--fc-tilt-y", "--fc-shine-x", "--fc-shine-y"]) c.style.removeProperty(name);
      }, 340);
      cleanups.add(timer);
    };
    const engage = (c: HTMLElement) => {
      card = c;
      bounds = c.getBoundingClientRect();
      if (getComputedStyle(c).position === "static") c.setAttribute("data-fc-tilt-static", "");
      if (!c.matches(OWN_SHEEN)) { sheen = document.createElement("fc-sheen"); sheen.setAttribute("aria-hidden", "true"); c.appendChild(sheen); }
      c.setAttribute("data-fc-tilt", "on");
    };
    const tick = () => {
      frame = 0;
      if (document.hidden || scrolling || x < 0) { release(); return; }
      // A pressed card keeps the tilt it has, so it never snaps flat in the moment before its page opens.
      if (held) return;
      const top = document.elementFromPoint(x, y);
      const found = top?.closest<HTMLElement>(CARDS) ?? null;
      const under = found && found.closest(".fc-app") && !found.closest(OWN_TILT) ? found : null;
      if (card && under !== card) {
        const r = bounds ?? card.getBoundingClientRect();
        const near = card.isConnected && x >= r.left - REACH && x <= r.right + REACH && y >= r.top - REACH && y <= r.bottom + REACH;
        // Stay with the card while the pointer is on its rim or the gap beside it; let go when another card or a bar covers it.
        if (under || !near || !top || !top.contains(card)) release();
      }
      if (!card) { if (!under) return; engage(under); }
      const c = card;
      if (!c) return;
      const drifting = !!c.closest(".fc-drift-track");
      const t = tiltFor(drifting ? c.getBoundingClientRect() : bounds ?? c.getBoundingClientRect(), x, y), still = calm.matches;
      c.style.setProperty("--fc-tilt-x", `${still ? 0 : t.rx.toFixed(2)}deg`);
      c.style.setProperty("--fc-tilt-y", `${still ? 0 : t.ry.toFixed(2)}deg`);
      c.style.setProperty("--fc-shine-x", `${(t.px * 100).toFixed(1)}%`);
      c.style.setProperty("--fc-shine-y", `${(t.py * 100).toFixed(1)}%`);
      // Ordinary cards only need a frame when the pointer moves. Moving rails still hand hover between cards.
      if (drifting && !still) frame = requestAnimationFrame(tick);
    };
    const wake = () => { if (!frame) frame = requestAnimationFrame(tick); };
    const move = (e: PointerEvent) => { if (e.pointerType !== "mouse") return; x = e.clientX; y = e.clientY; scrolling = false; wake(); };
    const down = () => { held = true; wake(); };
    const up = () => { held = false; wake(); };
    const gone = () => { x = -1; wake(); };
    // Cards rest flat while the page scrolls under a still pointer; the next mouse move brings the hover back.
    const scroll = () => { scrolling = true; wake(); };
    document.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerdown", down, { passive: true });
    document.addEventListener("pointerup", up, { passive: true });
    document.addEventListener("pointercancel", up, { passive: true });
    document.addEventListener("wheel", scroll, { passive: true });
    document.addEventListener("scroll", scroll, { passive: true, capture: true });
    document.addEventListener("visibilitychange", gone);
    document.documentElement.addEventListener("pointerleave", gone);
    window.addEventListener("blur", gone);
    return () => {
      document.removeEventListener("pointermove", move); document.removeEventListener("pointerdown", down);
      document.removeEventListener("pointerup", up); document.removeEventListener("pointercancel", up); document.removeEventListener("wheel", scroll);
      document.removeEventListener("scroll", scroll, true); document.removeEventListener("visibilitychange", gone);
      document.documentElement.removeEventListener("pointerleave", gone); window.removeEventListener("blur", gone);
      cancelAnimationFrame(frame); release();
      for (const timer of cleanups) clearTimeout(timer);
      for (const c of document.querySelectorAll<HTMLElement>('[data-fc-tilt]')) {
        c.querySelectorAll("fc-sheen").forEach(s => s.remove());
        c.removeAttribute("data-fc-tilt"); c.removeAttribute("data-fc-tilt-static");
        for (const name of ["--fc-tilt-x", "--fc-tilt-y", "--fc-shine-x", "--fc-shine-y"]) c.style.removeProperty(name);
      }
    };
  }, []);
}
