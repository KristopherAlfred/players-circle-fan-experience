import { useEffect, useRef, useState } from 'react';
import videoAsset from '@/assets/cinematic-intro/fancircle-final-intro.mp4.asset.json';
import { endIntroEntry, getIntroVideo, isIntroEntryActive, takePrimedPlayback } from '@/lib/fancircle/introVideoPlayer';
import { hasSeenVideoIntro, markVideoIntroSeen } from '@/lib/fancircle/videoIntroSession';

export const VIDEO_START_TIMEOUT_MS = 15000;
export const VIDEO_STALL_TIMEOUT_MS = 5000;

export function VideoIntroSplash({ onComplete, enabled = true }: { onComplete: () => void; enabled?: boolean }) {
  const host = useRef<HTMLElement>(null);
  const completed = useRef(false);
  const completeCallback = useRef(onComplete);
  const finish = useRef(() => {
    if (completed.current) return;
    completed.current = true;
    markVideoIntroSeen();
    endIntroEntry();
    completeCallback.current();
  });
  const [active, setActive] = useState(false);
  useEffect(() => { completeCallback.current = onComplete; }, [onComplete]);

  useEffect(() => {
    if (!enabled) { setActive(false); return; }
    completed.current = false;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    // An explicit Enter tap always plays the intro, even with the phone's
    // Reduce Motion setting on (common on iPhones); only automatic openings skip it.
    const tapped = isIntroEntryActive();
    if (!tapped && (hasSeenVideoIntro() || preference.matches)) {
      finish.current();
      return;
    }
    // Navigation may remount this before video playback starts; do not consume
    // the session until the browser actually plays it (or a terminal exit).
    setActive(true);
    const reduceMotion = () => { if (preference.matches && !tapped) finish.current(); };
    preference.addEventListener('change', reduceMotion);
    return () => preference.removeEventListener('change', reduceMotion);
  }, [enabled]);

  useEffect(() => {
    if (!enabled || !active || !host.current) return;
    const element = getIntroVideo(videoAsset.url);
    if (element.parentElement !== host.current) host.current.appendChild(element);
    let disposed = false;
    let watchdog = window.setTimeout(() => finish.current(), VIDEO_START_TIMEOUT_MS);
    // Safari can keep firing timeupdate while playback is frozen. Only actual
    // video progress may extend the stall deadline, not the event itself.
    let lastProgress = element.currentTime;
    const resetWatchdog = () => {
      window.clearTimeout(watchdog);
      watchdog = window.setTimeout(() => finish.current(), VIDEO_STALL_TIMEOUT_MS);
    };
    const progress = () => {
      if (element.currentTime <= lastProgress) return;
      lastProgress = element.currentTime;
      resetWatchdog();
    };
    const hardDeadline = window.setTimeout(() => finish.current(), VIDEO_START_TIMEOUT_MS + VIDEO_STALL_TIMEOUT_MS);
    element.addEventListener('timeupdate', progress);
    const playing = () => { markVideoIntroSeen(); resetWatchdog(); };
    element.addEventListener('playing', playing);
    const exit = () => finish.current();
    element.addEventListener('error', exit);
    element.addEventListener('ended', exit);
    const primed = takePrimedPlayback();
    let playback: Promise<void> | undefined;
    if (primed) playback = primed.then(() => {
      if (!disposed && !completed.current && element.paused) return element.play();
      return undefined;
    });
    else { element.muted = false; element.volume = 1; playback = element.play(); }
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
      window.clearTimeout(hardDeadline);
      element.removeEventListener('timeupdate', progress);
      element.removeEventListener('playing', playing);
      element.removeEventListener('error', exit);
      element.removeEventListener('ended', exit);
      element.pause();
      element.remove();
    };
  }, [active, enabled]);

  return <section ref={host} hidden={!enabled} className="fc-video-splash" aria-label="FanCircle opening intro" />;
}
