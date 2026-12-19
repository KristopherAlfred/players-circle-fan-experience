import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { DriftRail } from "@/components/fancircle/DriftRail";
import { useGlassTilt } from "@/components/fancircle/glassTilt";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); });

function frames() {
  let next = 0;
  const pending = new Map<number, FrameRequestCallback>();
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => { pending.set(++next, callback); return next; });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => pending.delete(id));
  return { pending, flush: (time: number) => act(() => { const work = [...pending.values()]; pending.clear(); work.forEach(callback => callback(time)); }) };
}

it("rests ordinary glass cards between mouse moves and releases them on scroll", () => {
  vi.useFakeTimers();
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("pointer: fine"), addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  const raf = frames();
  function Cards() { useGlassTilt(); return <div className="fc-app"><article className="fc-dl-card">Deal</article></div>; }
  const { container } = render(<Cards />);
  const card = container.querySelector("article")!;
  vi.spyOn(card, "getBoundingClientRect").mockReturnValue({ left: 0, top: 0, width: 200, height: 300, right: 200, bottom: 300 } as DOMRect);
  Object.defineProperty(document, "elementFromPoint", { configurable: true, value: () => card });
  const move = new Event("pointermove");
  Object.assign(move, { pointerType: "mouse", clientX: 140, clientY: 100 });
  document.dispatchEvent(move); raf.flush(16);
  expect(card).toHaveAttribute("data-fc-tilt", "on");
  expect(raf.pending.size).toBe(0);
  fireEvent.scroll(card); raf.flush(32);
  expect(card).toHaveAttribute("data-fc-tilt", "off");
  act(() => vi.advanceTimersByTime(340));
  expect(card).not.toHaveAttribute("data-fc-tilt");
  expect(card.querySelector("fc-sheen")).toBeNull();
});

it("only animates a drifting rail while visible and keeps manual reduced-motion swiping", () => {
  const raf = frames();
  let intersect: IntersectionObserverCallback = () => {};
  vi.stubGlobal("IntersectionObserver", class { constructor(callback: IntersectionObserverCallback) { intersect = callback; } observe() {} disconnect() {} });
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  const { getByRole, container } = render(<DriftRail label="Deals" count={5} render={(_, round) => <a key={round} href="/deals/sample">Deal</a>} />);
  expect(raf.pending.size).toBe(0);
  act(() => intersect([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver));
  raf.flush(16);
  expect(raf.pending.size).toBe(0);
  fireEvent.wheel(getByRole("group", { name: "Deals" }), { deltaX: 80, deltaY: 0 });
  raf.flush(32);
  expect(container.querySelector<HTMLElement>(".fc-drift-track")!.style.transform).toContain("-80px");
  expect(raf.pending.size).toBe(0);
  act(() => intersect([{ isIntersecting: false } as IntersectionObserverEntry], {} as IntersectionObserver));
  fireEvent.wheel(getByRole("group", { name: "Deals" }), { deltaX: 40, deltaY: 0 });
  expect(raf.pending.size).toBe(0);
});

it("keeps visible drift moving but stops its animation work when offscreen", () => {
  const raf = frames();
  let intersect: IntersectionObserverCallback = () => {};
  vi.stubGlobal("IntersectionObserver", class { constructor(callback: IntersectionObserverCallback) { intersect = callback; } observe() {} disconnect() {} });
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  const { container } = render(<DriftRail label="Live scores" count={5} render={(_, round) => <a key={round} href="/games/sample">Game</a>} />);
  act(() => intersect([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver));
  raf.flush(performance.now() + 16);
  const track = container.querySelector<HTMLElement>(".fc-drift-track")!;
  const before = track.style.transform;
  raf.flush(performance.now() + 48);
  expect(track.style.transform).not.toBe(before);
  expect(raf.pending.size).toBe(1);
  act(() => intersect([{ isIntersecting: false } as IntersectionObserverEntry], {} as IntersectionObserver));
  expect(raf.pending.size).toBe(0);
  act(() => intersect([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver));
  expect(raf.pending.size).toBe(1);
});