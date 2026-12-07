import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Link } from "@tanstack/react-router";
import { Maximize2, Minimize2, Play, Volume2, VolumeX, X } from "lucide-react";
import { PostActions, phoneScreenOf } from "./PostEngagement";

/** What the full-screen viewer shows beside a video. */
export type ReelInfo = { id: string; author: string; sub?: string; logo?: string; caption: string; sharePath: string; /** Team page the name and logo open. */ teamId?: string };
type ReelItem = ReelInfo & { src: string; poster?: string };

// One shared "now playing" slot: the on-screen video nearest the middle of the feed plays, every other one pauses.
const onScreen = new Set<HTMLVideoElement>();
const reels = new Map<string, ReelItem>();
const soundListeners = new Set<() => void>();
let soundOn = false;
let viewerOpen = false;

function start(v: HTMLVideoElement) {
  v.muted = !soundOn;
  v.play().catch(() => { v.muted = true; v.play().catch(() => undefined); });
}
const feedVideos = () => document.querySelectorAll<HTMLVideoElement>("video[data-feed-video]");
function syncPlayback() {
  let best: HTMLVideoElement | null = null; let bestGap = Infinity;
  if (!viewerOpen) for (const v of onScreen) {
    const r = v.getBoundingClientRect(); const frame = v.closest(".fc-layout")?.getBoundingClientRect();
    const middle = frame ? frame.top + frame.height / 2 : window.innerHeight / 2;
    const gap = Math.abs(r.top + r.height / 2 - middle);
    if (gap < bestGap) { best = v; bestGap = gap; }
  }
  for (const v of feedVideos()) { if (v !== best && !v.paused) v.pause(); }
  if (best?.paused) start(best);
}
function setSound(on: boolean) {
  soundOn = on;
  for (const v of document.querySelectorAll<HTMLVideoElement>("video[data-feed-video], video[data-reel-video]")) v.muted = !on;
  soundListeners.forEach(fn => fn());
}
const subscribeSound = (fn: () => void) => { soundListeners.add(fn); return () => { soundListeners.delete(fn); }; };
const useSound = () => useSyncExternalStore(subscribeSound, () => soundOn, () => false);

/** Feed video that plays by itself, muted, while it is on screen and pauses when scrolled away. A tap opens it full screen; the corner button turns sound on or off. With Reduce Motion on it stays still until opened. */
export function FeedVideo({ src, poster, label, reel }: { src: string; poster?: string; label: string; reel: ReelInfo }) {
  const video = useRef<HTMLVideoElement>(null);
  const sound = useSound();
  const [manual, setManual] = useState(false);
  const [viewer, setViewer] = useState<{ host: Element; items: ReelItem[]; start: number } | null>(null);
  const reelId = reel.id;
  useEffect(() => { reels.set(reelId, { ...reel, src, ...(poster ? { poster } : {}) }); return () => { reels.delete(reelId); }; });
  useEffect(() => {
    const v = video.current; if (!v) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || typeof IntersectionObserver === "undefined") { setManual(true); return; }
    const io = new IntersectionObserver(entries => {
      for (const e of entries) { if (e.intersectionRatio >= 0.6) onScreen.add(v); else onScreen.delete(v); }
      syncPlayback();
    }, { threshold: [0, 0.6, 1] });
    io.observe(v);
    return () => { io.disconnect(); onScreen.delete(v); v.pause(); };
  }, []);
  const open = () => {
    // Every video in the feed, in the order it appears, so swiping up continues through the feed.
    const items = [...feedVideos()].flatMap(v => { const item = reels.get(v.dataset["reel"] ?? ""); return item ? [item] : []; });
    const start = Math.max(0, items.findIndex(i => i.id === reelId));
    viewerOpen = true; syncPlayback();
    setViewer({ host: phoneScreenOf(video.current), items, start });
  };
  const close = () => { viewerOpen = false; setViewer(null); syncPlayback(); };
  useEffect(() => () => { if (viewer) { viewerOpen = false; syncPlayback(); } }, [viewer]);
  return <div className="fc-feed-video">
    <video ref={video} data-feed-video data-reel={reelId} src={src} poster={poster} muted loop playsInline preload="metadata" aria-label={label} />
    <button type="button" className="fc-feed-video-open" onClick={open} aria-label={`Open video full screen: ${label}`}>{manual && <span className="fc-highlight-play"><Play size={20} fill="currentColor" /></span>}</button>
    {!manual && <button type="button" className="fc-feed-video-sound" onClick={() => setSound(!soundOn)} aria-label={sound ? "Turn sound off" : "Turn sound on"}>{sound ? <Volume2 size={13} /> : <VolumeX size={13} />}</button>}
    {viewer && createPortal(<ReelViewer items={viewer.items} start={viewer.start} onClose={close} />, viewer.host)}
  </div>;
}

/** Full-screen, swipe-up viewer for feed videos, kept inside the phone screen. */
function ReelViewer({ items, start: first, onClose }: { items: ReelItem[]; start: number; onClose: () => void }) {
  const scroller = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const sound = useSound();
  const [active, setActive] = useState(first);
  const [paused, setPaused] = useState(false);
  const [whole, setWhole] = useState(false); // false: the video fills the screen; true: the whole wide picture is shown
  useLayoutEffect(() => { const el = scroller.current; if (el) el.scrollTop = first * el.clientHeight; closeButton.current?.focus(); }, [first]);
  useEffect(() => {
    const el = scroller.current; if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(entries => {
      for (const e of entries) if (e.intersectionRatio >= 0.6) setActive(Number((e.target as HTMLElement).dataset["index"]));
    }, { root: el, threshold: 0.6 });
    el.querySelectorAll("[data-index]").forEach(slide => io.observe(slide));
    return () => io.disconnect();
  }, [items.length]);
  useEffect(() => {
    setPaused(false);
    scroller.current?.querySelectorAll<HTMLVideoElement>("video[data-reel-video]").forEach(v => { if (Number(v.dataset["index"]) === active) start(v); else v.pause(); });
  }, [active]);
  useEffect(() => { const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); }; window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey); }, [onClose]);
  const toggle = (v: HTMLVideoElement | null) => { if (!v) return; if (v.paused) { start(v); setPaused(false); } else { v.pause(); setPaused(true); } };
  return <div className={`fc-reel${whole ? " fc-reel-whole" : ""}`} role="dialog" aria-modal="true" aria-label="Video viewer">
    <div className="fc-reel-scroller" ref={scroller}>{items.map((item, i) => <article key={item.id} className="fc-reel-slide" data-index={i}>
      {/* Only the video on screen and its neighbours load, so a long feed stays light. */}
      <video data-reel-video data-index={i} {...(Math.abs(i - active) <= 1 ? { src: item.src } : {})} {...(item.poster ? { poster: item.poster } : {})} muted={!sound} loop playsInline preload="metadata" aria-label={item.caption} />
      <button type="button" className="fc-reel-tap" aria-label={i === active && paused ? "Play video" : "Pause video"} onClick={e => toggle(e.currentTarget.previousElementSibling as HTMLVideoElement | null)}>{i === active && paused && <span className="fc-highlight-play"><Play size={22} fill="currentColor" /></span>}</button>
      <div className="fc-reel-info">
        {(() => { const who = <><span>{item.logo ? <img src={item.logo} alt="" /> : item.author.charAt(0)}</span><div><strong>{item.author}</strong>{item.sub && <small>{item.sub}</small>}</div></>;
          return item.teamId ? <Link to="/teams/$id" params={{ id: item.teamId }} className="fc-reel-author" aria-label={`Open ${item.author} profile`} onClick={onClose}>{who}</Link> : <div className="fc-reel-author">{who}</div>; })()}
        <p>{item.caption}</p>
      </div>
      <PostActions reel target={{ id: item.id, title: item.caption, sharePath: item.sharePath }} />
    </article>)}</div>
    <button ref={closeButton} type="button" className="fc-reel-close" aria-label="Close video" onClick={onClose}><X size={18} /></button>
    <button type="button" className="fc-reel-fit" aria-pressed={whole} aria-label={whole ? "Fill the screen" : "Show the whole video"} onClick={() => setWhole(w => !w)}>{whole ? <Maximize2 size={15} /> : <Minimize2 size={15} />}</button>
    <button type="button" className="fc-reel-sound" aria-label={sound ? "Turn sound off" : "Turn sound on"} onClick={() => setSound(!soundOn)}>{sound ? <Volume2 size={16} /> : <VolumeX size={16} />}</button>
  </div>;
}
