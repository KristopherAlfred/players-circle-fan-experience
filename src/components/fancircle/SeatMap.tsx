import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Minus, Plus, RotateCcw } from "lucide-react";
import type { SeatSection, TicketLevelId } from "@/lib/fancircle/tickets";

const W = 340, H = 290, CX = 170, CY = 145, MIN = 1, MAX = 4;
const RINGS: Record<TicketLevelId, [number, number, number, number]> = { lower: [62, 44, 98, 78], club: [101, 81, 122, 101], upper: [125, 104, 162, 138] };
type View = { k: number; x: number; y: number };
const clamp = (v: View): View => { const k = Math.min(MAX, Math.max(MIN, v.k)); return { k, x: Math.min(0, Math.max(W * (1 - k), v.x)), y: Math.min(0, Math.max(H * (1 - k), v.y)) }; };
/** Zooms to `k` keeping the map point under (px, py) where it is. */
const zoomAt = (v: View, k: number, px: number, py: number): View => { const next = Math.min(MAX, Math.max(MIN, k)), r = next / v.k; return clamp({ k: next, x: px - (px - v.x) * r, y: py - (py - v.y) * r }); };

function wedge(section: SeatSection) {
  const [rxi, ryi, rxo, ryo] = RINGS[section.level.id], step = (Math.PI * 2) / section.level.count, gap = step * .06;
  const a0 = -Math.PI / 2 + section.index * step + gap, a1 = a0 + step - gap * 2, mid = (a0 + a1) / 2;
  const p = (rx: number, ry: number, a: number) => `${(CX + rx * Math.cos(a)).toFixed(1)} ${(CY + ry * Math.sin(a)).toFixed(1)}`;
  return { d: `M${p(rxo, ryo, a0)}A${rxo} ${ryo} 0 0 1 ${p(rxo, ryo, a1)}L${p(rxi, ryi, a1)}A${rxi} ${ryi} 0 0 0 ${p(rxi, ryi, a0)}Z`, lx: CX + ((rxi + rxo) / 2) * Math.cos(mid), ly: CY + ((ryi + ryo) / 2) * Math.sin(mid) };
}

/** An illustrative seating bowl: tap a section to pick it; pinch, Ctrl-scroll or the buttons zoom, and a zoomed map drags to pan. */
export function SeatMap({ sections, selected, level, onSelect }: { sections: SeatSection[]; selected?: string; level?: TicketLevelId; onSelect: (id: string) => void }) {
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
    <svg ref={svg} viewBox={`0 0 ${W} ${H}`} role="group" aria-label="Seating map" style={{ touchAction: view.k > 1 ? "none" : "pan-y" }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
        <rect className="fc-tix-field" x={CX - 46} y={CY - 26} width="92" height="52" rx="5" />
        <path className="fc-tix-field-lines" d={`M${CX} ${CY - 26}V${CY + 26}M${CX - 23} ${CY - 26}V${CY + 26}M${CX + 23} ${CY - 26}V${CY + 26}`} />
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
      <button type="button" aria-label="Zoom in" onClick={() => button(view.k * 1.5)} disabled={view.k >= MAX}><Plus /></button>
      <button type="button" aria-label="Zoom out" onClick={() => button(view.k / 1.5)} disabled={view.k <= MIN}><Minus /></button>
      <button type="button" aria-label="Reset map" onClick={() => setView({ k: 1, x: 0, y: 0 })} disabled={view.k === 1}><RotateCcw /></button>
    </div>
    <ul className="fc-tix-legend"><li className="is-picked">Selected</li><li className="is-open">Available</li><li className="is-sold">Unavailable</li></ul>
  </div>;
}
