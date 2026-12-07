import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Play, Volume2, VolumeX } from "lucide-react";

// One shared "now playing" slot: the on-screen video nearest the middle of the feed plays, every other one pauses.
const onScreen = new Set<HTMLVideoElement>();
const soundListeners = new Set<() => void>();
let soundOn = false;

function start(v: HTMLVideoElement) {
  v.muted = !soundOn;
  v.play().catch(() => { v.muted = true; v.play().catch(() => undefined); });
}
function syncPlayback() {
  let best: HTMLVideoElement | null = null; let bestGap = Infinity;
  for (const v of onScreen) {
    const r = v.getBoundingClientRect(); const frame = v.closest(".fc-layout")?.getBoundingClientRect();
    const middle = frame ? frame.top + frame.height / 2 : window.innerHeight / 2;
    const gap = Math.abs(r.top + r.height / 2 - middle);
    if (gap < bestGap) { best = v; bestGap = gap; }
  }
  for (const v of document.querySelectorAll<HTMLVideoElement>("video[data-feed-video]")) { if (v !== best && !v.paused) v.pause(); }
  if (best?.paused) start(best);
}
function setSound(on: boolean) {
  soundOn = on;
  for (const v of document.querySelectorAll<HTMLVideoElement>("video[data-feed-video]")) v.muted = !on;
  soundListeners.forEach(fn => fn());
}
const subscribeSound = (fn: () => void) => { soundListeners.add(fn); return () => { soundListeners.delete(fn); }; };

/** Feed video that plays by itself, muted, while it is on screen and pauses when scrolled away; a tap turns sound on or off. With Reduce Motion on it waits for a tap to play. */
export function FeedVideo({ src, poster, label }: { src: string; poster?: string; label: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const sound = useSyncExternalStore(subscribeSound, () => soundOn, () => false);
  const [manual, setManual] = useState(false);
  const [paused, setPaused] = useState(true);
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
  const tap = () => {
    const v = video.current; if (!v) return;
    if (!manual) { setSound(!soundOn); return; }
    if (v.paused) { v.muted = false; v.play().catch(() => undefined); } else v.pause();
  };
  return <div className="fc-feed-video">
    <video ref={video} data-feed-video src={src} poster={poster} muted loop playsInline preload="metadata" aria-label={label} onPlay={() => setPaused(false)} onPause={() => setPaused(true)} />
    <button type="button" onClick={tap} aria-label={manual ? (paused ? `Play video: ${label}` : `Pause video: ${label}`) : sound ? "Turn sound off" : "Turn sound on"}>
      {manual ? paused && <span className="fc-highlight-play"><Play size={20} fill="currentColor" /></span> : <span className="fc-feed-video-sound">{sound ? <Volume2 size={13} /> : <VolumeX size={13} />}</span>}
    </button>
  </div>;
}
