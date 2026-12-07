import { useEffect, useRef, useState } from 'react';
import videoAsset from '@/assets/cinematic-intro/fancircle-final-intro.mp4.asset.json';
import { hasSeenVideoIntro, markVideoIntroSeen } from '@/lib/fancircle/videoIntroSession';

export const VIDEO_START_TIMEOUT_MS = 15000;
export const VIDEO_STALL_TIMEOUT_MS = 5000;

export function VideoIntroSplash({ onComplete }: { onComplete: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const completed = useRef(false);
  const completeCallback = useRef(onComplete);
  const finish = useRef(() => {
    if (completed.current) return;
    completed.current = true;
    markVideoIntroSeen();
    completeCallback.current();
  });
  const [active, setActive] = useState(false);
  useEffect(() => { completeCallback.current = onComplete; }, [onComplete]);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (hasSeenVideoIntro() || preference.matches) {
      finish.current();
      return;
    }
    // Navigation may remount this before video playback starts; do not consume
    // the session until the browser actually plays it (or a terminal exit).
    setActive(true);
    const reduceMotion = () => { if (preference.matches) finish.current(); };
    preference.addEventListener('change', reduceMotion);
    return () => preference.removeEventListener('change', reduceMotion);
  }, []);

  useEffect(() => {
    const element = video.current;
    if (!active || !element) return;
    let disposed = false;
    let watchdog = window.setTimeout(() => finish.current(), VIDEO_START_TIMEOUT_MS);
    const resetWatchdog = () => {
      window.clearTimeout(watchdog);
      watchdog = window.setTimeout(() => finish.current(), VIDEO_STALL_TIMEOUT_MS);
    };
    element.addEventListener('timeupdate', resetWatchdog);
    const playing = () => { markVideoIntroSeen(); resetWatchdog(); };
    element.addEventListener('playing', playing);
    const exit = () => finish.current();
    element.addEventListener('error', exit);
    element.addEventListener('ended', exit);
    element.muted = false;
    element.volume = 1;
    const playback = element.play();
    playback?.catch(() => {
      if (disposed || completed.current) return;
      // Browsers may reject sound on direct entry or after navigation.
      // Keep the intro moving when browser policy prevents audio autoplay.
      element.muted = true;
      element.play()?.catch(() => {
        if (disposed) return;
        // Some phones (e.g. low-power mode) block all autoplay: start on the first tap.
        const tapToPlay = () => { element.muted = false; element.play()?.catch(() => { element.muted = true; element.play()?.catch(exit); }); };
        element.parentElement?.addEventListener('pointerdown', tapToPlay, { once: true });
      });
    });
    return () => {
      disposed = true;
      window.clearTimeout(watchdog);
      element.removeEventListener('timeupdate', resetWatchdog);
      element.removeEventListener('playing', playing);
      element.removeEventListener('error', exit);
      element.removeEventListener('ended', exit);
      element.pause();
    };
  }, [active]);

  return <section className="fc-video-splash" aria-label="FanCircle opening intro">
    {active && <video ref={video} className="fc-video-splash-media" src={videoAsset.url} playsInline webkit-playsinline="true" preload="auto" disablePictureInPicture disableRemotePlayback controlsList="nodownload nofullscreen noremoteplayback noplaybackrate" onContextMenu={(e) => e.preventDefault()} aria-label="Official FanCircle intro" />}
  </section>;
}