import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import videoAsset from '@/assets/cinematic-intro/fancircle-final-intro.mp4.asset.json';
import { hasSeenVideoIntro, markVideoIntroSeen } from '@/lib/fancircle/videoIntroSession';

export const VIDEO_START_TIMEOUT_MS = 6000;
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
    // Claim this session immediately, so navigating away cannot replay the intro.
    markVideoIntroSeen();
    setActive(true);
    const reduceMotion = () => { if (preference.matches) finish.current(); };
    preference.addEventListener('change', reduceMotion);
    return () => preference.removeEventListener('change', reduceMotion);
  }, []);

  useEffect(() => {
    const element = video.current;
    if (!active || !element) return;
    let watchdog = window.setTimeout(() => finish.current(), VIDEO_START_TIMEOUT_MS);
    const resetWatchdog = () => {
      window.clearTimeout(watchdog);
      watchdog = window.setTimeout(() => finish.current(), VIDEO_STALL_TIMEOUT_MS);
    };
    element.addEventListener('timeupdate', resetWatchdog);
    element.addEventListener('playing', resetWatchdog);
    const exit = () => finish.current();
    element.addEventListener('error', exit);
    element.addEventListener('ended', exit);
    element.muted = true;
    const playback = element.play();
    playback?.catch(exit);
    return () => {
      window.clearTimeout(watchdog);
      element.removeEventListener('timeupdate', resetWatchdog);
      element.removeEventListener('playing', resetWatchdog);
      element.removeEventListener('error', exit);
      element.removeEventListener('ended', exit);
      element.pause();
    };
  }, [active]);

  return <section className="fc-video-splash" aria-label="FanCircle opening intro">
    {active && <video ref={video} className="fc-video-splash-media" src={videoAsset.url} autoPlay muted playsInline preload="auto" aria-label="Official FanCircle intro" />}
    <Button variant="ghost" className="fc-video-splash-skip" onClick={() => finish.current()}>Skip Intro</Button>
  </section>;
}