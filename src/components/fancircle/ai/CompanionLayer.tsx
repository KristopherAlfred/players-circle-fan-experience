import { Component, lazy, Suspense, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { MessageCircle, Orbit, Smile, X } from "lucide-react";
import { feel, hush, live, move, restorePrefs, setPrefs, useCompanion } from "@/lib/fancircle/ai/companion";
import { restoreMemory } from "@/lib/fancircle/ai/memory";
import { restoreTrips } from "@/lib/fancircle/ai/trips";
import { cssRgb, glassPalette, teamColors } from "@/lib/fancircle/ai/teamColors";
import { teamById } from "@/lib/fancircle/teamCatalog";
import { useFollowTeam } from "./useFavoriteTeam";

const Scene = lazy(() => import("./CompanionScene"));
/** Pages where a floating button would sit on the step the fan is finishing. */
const CLEAR = /^\/$|^\/watch-parties\/new|^\/tickets\/.+\/(checkout|seats|circle|view)|^\/restaurant-preview/;

export function useCalm() {
  const [calm, setCalm] = useState(false);
  useEffect(() => { const q = window.matchMedia("(prefers-reduced-motion: reduce)"); const read = () => setCalm(q.matches); read(); q.addEventListener("change", read); return () => q.removeEventListener("change", read); }, []);
  return calm;
}
/** The team's colours as CSS, for everything around the glass. */
export function usePaint(): CSSProperties {
  const { prefs: { teamId } } = useCompanion();
  return useMemo(() => { const p = glassPalette(teamColors(teamId)); return { "--co-deep": cssRgb(p.deep), "--co-body": cssRgb(p.body), "--co-rim": cssRgb(p.rim), "--co-glow": cssRgb(p.glow) } as CSSProperties; }, [teamId]);
}
let gpu: boolean | null = null;
function hasWebGL() { if (gpu === null) { try { const c = document.createElement("canvas"), g = c.getContext("webgl2"); gpu = !!g; g?.getExtension("WEBGL_lose_context")?.loseContext(); } catch { gpu = false; } } return gpu; }
/** The same character drawn with CSS: the resting button, and the stand-in where 3D isn't available. */
export function StillOrb({ state }: { state?: string }) { return <span className="fc-orb" data-state={state} aria-hidden="true"><i /><i /><b /></span>; }
class Safe extends Component<{ children: ReactNode; fallback: ReactNode }, { broken: boolean }> { override state = { broken: false }; static getDerivedStateFromError() { return { broken: true }; } override componentDidCatch(error: unknown) { console.error("FanCircle AI 3D view stopped", error); } override render() { return this.state.broken ? this.props.fallback : this.props.children; } }

/** Keeps a panel beside the companion as it moves, on whichever side has room. */
function Beside({ children, className }: { children: ReactNode; className: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let frame = 0; const place = () => { const el = ref.current, host = el?.parentElement; if (el && host) { const { x, y, r } = live.at, left = x > host.clientWidth / 2, w = el.offsetWidth, h = el.offsetHeight, big = r > 60;
      const px = big ? host.clientWidth / 2 - w / 2 : left ? x - r - 12 - w : x + r + 12, py = big ? y + r + 4 : Math.max(96, Math.min(host.clientHeight - 96 - h, y - h / 2));
      el.style.transform = `translate3d(${Math.max(10, Math.min(host.clientWidth - w - 10, px)).toFixed(1)}px,${py.toFixed(1)}px,0)`; el.dataset["side"] = big ? "top" : left ? "right" : "left"; } frame = requestAnimationFrame(place); }; place();
    return () => cancelAnimationFrame(frame);
  }, []);
  return <div ref={ref} className={className}>{children}</div>;
}

export function CompanionLayer({ page, ready }: { page: string; ready: boolean }) {
  const { state, prefs, bubble, flying } = useCompanion(); const calm = useCalm(), paint = usePaint(); const box = useRef<HTMLDivElement>(null), rest = useRef<HTMLAnchorElement>(null);
  const [mounted, setMounted] = useState(false), [menu, setMenu] = useState(false), [awake, setAwake] = useState(true);
  useFollowTeam();
  useEffect(() => { restorePrefs(); restoreMemory(); restoreTrips(); setMounted(true); }, []);
  useEffect(() => { if (page !== "/ai") live.from = page; }, [page]);
  const home = page === "/ai", clear = CLEAR.test(page), out = mounted && ready && (home || (prefs.roam && !clear) || (flying && !clear)), team = prefs.teamId ? teamById(prefs.teamId) : undefined;
  const three = out && hasWebGL();
  useEffect(() => { setMenu(false); }, [page]);
  useEffect(() => { live.hold = menu; if (!menu) return; const close = (e: KeyboardEvent) => { if (e.key === "Escape") setMenu(false); }; window.addEventListener("keydown", close); return () => { window.removeEventListener("keydown", close); live.hold = false; }; }, [menu]);
  useEffect(() => { const read = () => setAwake(!document.hidden); document.addEventListener("visibilitychange", read); return () => document.removeEventListener("visibilitychange", read); }, []);
  // It waits at the side while the fan scrolls or types.
  useEffect(() => { const wait = () => { live.hushUntil = performance.now() + 2200; }; window.addEventListener("scroll", wait, { capture: true, passive: true }); window.addEventListener("input", wait, true); return () => { window.removeEventListener("scroll", wait, true); window.removeEventListener("input", wait, true); }; }, []);
  // While it rests as a button, or without 3D, panels still need to know where it is.
  useEffect(() => { if (out && three) return; const el = live.slot && out ? live.slot : rest.current, host = el?.closest(".fc-app"); if (!el || !host) return; const a = el.getBoundingClientRect(), b = host.getBoundingClientRect(); live.at = { x: a.left - b.left + a.width / 2, y: a.top - b.top + a.height / 2, r: a.width / 2 }; }, [out, three, bubble, page]);
  if (!mounted || !ready || clear) return null;
  const tap = () => { move("wink"); if (home) { move("bounce"); if (state === "idle") feel("greeting", 1500); } else setMenu(v => !v); };
  return <div className="fc-co-layer" style={paint}>
    {out && (three ? <div ref={box} className="fc-co-box"><Safe fallback={<StillOrb />}><Suspense fallback={null}><Scene box={box} calm={calm} awake={awake} /></Suspense></Safe><button type="button" className="fc-co-hit" onClick={tap} aria-label={home ? "FanCircle AI companion. Tap to make it wink" : "FanCircle AI companion"} aria-expanded={home ? undefined : menu} /></div>
      : !home && <button type="button" className="fc-co-still" onClick={tap} aria-label="FanCircle AI companion" aria-expanded={menu}><StillOrb state={state} /></button>)}
    {!out && <Link ref={rest} to="/ai" className="fc-co-rest" aria-label="Open FanCircle AI"><StillOrb state={bubble ? "happy" : undefined} /></Link>}
    {menu && !home && <Beside className="fc-co-menu"><strong>{team ? `${team.name} mode` : "What's the game plan?"}</strong><Link to="/ai"><MessageCircle aria-hidden="true" />Ask me something</Link><button type="button" onClick={() => { setMenu(false); move("lap"); }}><Orbit aria-hidden="true" />Fly a lap</button><button type="button" onClick={() => { move("wink"); }}><Smile aria-hidden="true" />Wink</button><button type="button" onClick={() => { setMenu(false); setPrefs({ roam: false }); }}><X aria-hidden="true" />Take a break</button></Beside>}
    {bubble && !menu && <Beside key={bubble.id} className="fc-co-say"><p role="status">{bubble.to ? <Link to="/games/$league/$id" params={bubble.to} onClick={hush}>{bubble.text}</Link> : bubble.text}</p><button type="button" aria-label="Dismiss update" onClick={hush}><X aria-hidden="true" /></button></Beside>}
  </div>;
}
