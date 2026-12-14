import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { Minus, Plus, RotateCcw } from "lucide-react";
import type { SeatSection, TicketLevelId } from "@/lib/fancircle/tickets";

const W = 340, H = 236, CX = 170, CY = 118, MIN = 1, MAX = 4, BOWL = 3.2, STEPS = 240;
/** Each level's ring as inner and outer half-widths and half-heights of a rounded-rectangle bowl. */
const RINGS: Record<TicketLevelId, [number, number, number, number]> = { lower: [70, 40, 98, 60], club: [101, 63, 124, 80], upper: [127, 83, 158, 106] };
type View = { k: number; x: number; y: number };
const clamp = (v: View): View => { const k = Math.min(MAX, Math.max(MIN, v.k)); return { k, x: Math.min(0, Math.max(W * (1 - k), v.x)), y: Math.min(0, Math.max(H * (1 - k), v.y)) }; };
/** Zooms to `k` keeping the map point under (px, py) where it is. */
const zoomAt = (v: View, k: number, px: number, py: number): View => { const next = Math.min(MAX, Math.max(MIN, k)), r = next / v.k; return clamp({ k: next, x: px - (px - v.x) * r, y: py - (py - v.y) * r }); };

const curve = (a: number, b: number, t: number): [number, number] => { const c = Math.cos(t), n = Math.sin(t); return [CX + a * Math.sign(c) * Math.abs(c) ** (2 / BOWL), CY + b * Math.sign(n) * Math.abs(n) ** (2 / BOWL)]; };
/** The dark concourse the stands sit on, a little wider than the upper ring. */
const BASE = `M${Array.from({ length: 72 }, (_, i) => curve(162, 110, (i / 72) * Math.PI * 2).map(n => n.toFixed(1)).join(" ")).join("L")}Z`;
const SHADES: [string, string, string][] = [["lower", "oklch(.66 .18 256)", "oklch(.42 .17 260)"], ["club", "oklch(.52 .15 258)", "oklch(.32 .12 262)"], ["upper", "oklch(.4 .1 262)", "oklch(.25 .07 266)"], ["picked", "oklch(.74 .22 20)", "oklch(.52 .23 24)"]];
const cutCache = new Map<string, number[]>();
/** Angles that split a ring into sections of equal length along the stand, starting at the north end. */
function cuts(level: TicketLevelId, count: number): number[] {
  const key = `${level}:${count}`, saved = cutCache.get(key); if (saved) return saved;
  const [ai, bi, ao, bo] = RINGS[level], a = (ai + ao) / 2, b = (bi + bo) / 2, at = (i: number) => -Math.PI / 2 + (i / STEPS) * Math.PI * 2;
  const run = [0]; let last = curve(a, b, at(0));
  for (let i = 1; i <= STEPS; i++) { const p = curve(a, b, at(i)); run.push((run[i - 1] ?? 0) + Math.hypot(p[0] - last[0], p[1] - last[1])); last = p; }
  const total = run[STEPS] ?? 1, out: number[] = []; let i = 0;
  for (let k = 0; k <= count; k++) { const want = (k / count) * total; while (i < STEPS - 1 && (run[i + 1] ?? total) < want) i++; const lo = run[i] ?? 0, hi = run[i + 1] ?? total; out.push(at(i + (hi > lo ? (want - lo) / (hi - lo) : 0))); }
  cutCache.set(key, out); return out;
}
function wedge(section: SeatSection) {
  const [ai, bi, ao, bo] = RINGS[section.level.id], list = cuts(section.level.id, section.level.count);
  const from = list[section.index] ?? 0, to = list[section.index + 1] ?? from, gap = (to - from) * .045, a0 = from + gap, a1 = to - gap, mid = (a0 + a1) / 2;
  const arc = (a: number, b: number, back: boolean) => Array.from({ length: 7 }, (_, i) => { const [x, y] = curve(a, b, back ? a1 - ((a1 - a0) * i) / 6 : a0 + ((a1 - a0) * i) / 6); return `${x.toFixed(1)} ${y.toFixed(1)}`; }).join("L");
  const [lx, ly] = curve((ai + ao) / 2, (bi + bo) / 2, mid);
  return { d: `M${arc(ao, bo, false)}L${arc(ai, bi, true)}Z`, lx, ly };
}

/** An illustrative seating bowl: tap a section to pick it; pinch, Ctrl-scroll or the buttons zoom, and a zoomed map drags to pan. */
export function SeatMap({ sections, selected, level, onSelect, marks = [], children }: { sections: SeatSection[]; selected?: string; level?: TicketLevelId; onSelect: (id: string) => void; /** Up to three logos painted on the field: home, centre, away. */ marks?: (string | undefined)[]; children?: ReactNode }) {
  const [view, setView] = useState<View>({ k: 1, x: 0, y: 0 });
  const live = useRef(view); live.current = view;
  const svg = useRef<SVGSVGElement>(null);
  const touch = useRef({ points: new Map<number, { x: number; y: number }>(), dragged: false, pinch: 0, startK: 1 });
  const shapes = useMemo(() => sections.map(section => ({ section, ...wedge(section) })), [sections]);
  const toMap = (clientX: number, clientY: number) => { const r = svg.current!.getBoundingClientRect(); return { x: ((clientX - r.left) / r.width) * W, y: ((clientY - r.top) / r.height) * H, scale: W / r.width }; };

  useEffect(() => {
    const el = svg.current; if (!el) return;
    const onWheel = (e: WheelEvent) => {
      const v = live.current, unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 100 : 1, m = toMap(e.clientX, e.clientY);
      if (e.ctrlKey) { e.preventDefault(); setView(zoomAt(v, v.k * Math.exp(-e.deltaY * unit * .01), m.x, m.y)); return; }
      if (v.k <= 1) return; // not zoomed: the page scrolls as usual
      e.preventDefault(); setView(clamp({ k: v.k, x: v.x - e.deltaX * unit * m.scale, y: v.y - e.deltaY * unit * m.scale }));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const spread = () => { const [a, b] = [...touch.current.points.values()]; return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0; };
  const down = (e: ReactPointerEvent) => { const t = touch.current; t.points.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (t.points.size === 1) t.dragged = false; if (t.points.size === 2) { t.pinch = spread(); t.startK = live.current.k; t.dragged = true; } };
  const move = (e: ReactPointerEvent) => {
    const t = touch.current, last = t.points.get(e.pointerId); if (!last) return;
    const dx = e.clientX - last.x, dy = e.clientY - last.y; t.points.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (t.points.size === 2 && t.pinch) { const [a, b] = [...t.points.values()]; const m = toMap((a!.x + b!.x) / 2, (a!.y + b!.y) / 2); setView(zoomAt(live.current, t.startK * (spread() / t.pinch), m.x, m.y)); return; }
    if (live.current.k <= 1) return;
    if (!t.dragged && Math.hypot(dx, dy) < 3) { t.points.set(e.pointerId, last); return; }
    if (!t.dragged) { t.dragged = true; svg.current?.setPointerCapture(e.pointerId); }
    const s = toMap(0, 0).scale; setView(v => clamp({ k: v.k, x: v.x + dx * s, y: v.y + dy * s }));
  };
  const up = (e: ReactPointerEvent) => { const t = touch.current; t.points.delete(e.pointerId); if (t.points.size < 2) t.pinch = 0; };
  const pick = (section: SeatSection) => { if (touch.current.dragged || !section.available) return; onSelect(section.id); };
  const button = (k: number) => setView(v => zoomAt(v, k, W / 2, H / 2));

  return <div className="fc-tix-map">
    <svg ref={svg} className="fc-tix-map-svg" viewBox={`0 0 ${W} ${H}`} role="group" aria-label="Seating map" style={{ touchAction: view.k > 1 ? "none" : "pan-y" }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <defs>{SHADES.map(([id, top, low]) => <linearGradient key={id} id={`tix-${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={top} /><stop offset="1" stopColor={low} /></linearGradient>)}
        <radialGradient id="tix-bowl" cx=".5" cy=".5" r=".6"><stop offset=".35" stopColor="oklch(.2 .03 262)" /><stop offset="1" stopColor="oklch(.1 .015 266)" /></radialGradient></defs>
      <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
        <path className="fc-tix-bowl" d={BASE} aria-hidden="true" />
        <rect className="fc-tix-field" x={CX - 56} y={CY - 27} width="112" height="54" rx="3" />
        {[0, 2, 4, 6].map(i => <rect key={i} className="fc-tix-mow" x={CX - 56 + i * 14} y={CY - 27} width="14" height="54" aria-hidden="true" />)}
        <path className="fc-tix-field-lines" d={[-42, -28, -14, 0, 14, 28, 42].map(x => `M${CX + x} ${CY - 27}V${CY + 27}`).join("")} />
        {marks.map((src, i) => src && <image key={i} className={i === 1 ? "is-round" : undefined} href={src} x={CX + (i - 1) * 34 - 11} y={CY - 11} width="22" height="22" preserveAspectRatio="xMidYMid meet" aria-hidden="true" />)}
        <g className="fc-tix-compass" aria-hidden="true"><text x={CX} y="6">NORTH</text><text x={CX} y={H - 4}>SOUTH</text><text transform={`translate(5 ${CY}) rotate(-90)`}>WEST</text><text transform={`translate(${W - 5} ${CY}) rotate(90)`}>EAST</text></g>
        {shapes.map(({ section, d, lx, ly }) => {
          const off = !!level && section.level.id !== level;
          return <g key={section.id} className={`fc-tix-sec is-${section.level.id}${section.available ? "" : " is-sold"}${selected === section.id ? " is-picked" : ""}${off ? " is-off" : ""}`}>
            <path d={d} role="button" tabIndex={section.available ? 0 : -1} aria-disabled={!section.available} aria-pressed={selected === section.id} aria-label={`Section ${section.id}, ${section.level.name}, ${section.available ? `from $${section.level.price}` : "unavailable"}`} onClick={() => pick(section)} onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (section.available) onSelect(section.id); } }} />
            <text x={lx} y={ly} aria-hidden="true">{section.id}</text>
          </g>;
        })}
      </g>
    </svg>
    <div className="fc-tix-zoom">
      <button type="button" aria-label="Zoom out" onClick={() => button(view.k / 1.5)} disabled={view.k <= MIN}><Minus /></button>
      <button type="button" aria-label="Reset map" onClick={() => setView({ k: 1, x: 0, y: 0 })} disabled={view.k === 1}><RotateCcw /></button>
      <button type="button" aria-label="Zoom in" onClick={() => button(view.k * 1.5)} disabled={view.k >= MAX}><Plus /></button>
    </div>
    <div className="fc-tix-maptools"><ul className="fc-tix-legend"><li className="is-picked">Selected</li><li className="is-open">Available</li><li className="is-sold">Unavailable</li><li className="is-club">Premium / Club</li></ul>{children}</div>
  </div>;
}
