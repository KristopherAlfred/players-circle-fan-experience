import { useEffect, useRef } from "react";
import video from "@/assets/fancircle/landing-motion.mp4.asset.json";
import poster from "@/assets/fancircle/landing-motion-poster.jpg.asset.json";

/** Separate decorative player; never shares the cinematic Enter intro element. */
export function LandingVideoBackground() {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const player = ref.current;
    if (!player) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      player.muted = true;
      player.defaultMuted = true;
      if (motion.matches || document.hidden) player.pause();
      else void player.play().catch(() => { /* The poster stays visible if autoplay is blocked. */ });
    };
    sync();
    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      player.pause();
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);
  return <div className="fc-landing-background" aria-hidden="true"><img src={poster.url} alt="" /><video ref={ref} src={video.url} poster={poster.url} autoPlay muted loop playsInline preload="metadata" disablePictureInPicture disableRemotePlayback tabIndex={-1} onVolumeChange={e => { if (!e.currentTarget.muted) e.currentTarget.muted = true; }} /><div className="fc-landing-background-glass" /></div>;
}