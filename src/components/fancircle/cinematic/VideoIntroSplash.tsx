import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Volume2, VolumeX } from 'lucide-react';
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
  const [muted, setMuted] = useState(false);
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
      // Keep the intro moving and offer a user-gesture sound control.
      element.muted = true;
      setMuted(true);
      element.play()?.catch(() => { if (!disposed) exit(); });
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

  const toggleSound = () => {
    const element = video.current;
    if (!element) return;
    const nextMuted = !element.muted;
    element.muted = nextMuted;
    setMuted(nextMuted);
    if (!nextMuted) {
      element.volume = 1;
      element.play()?.catch(() => {
        element.muted = true;
        setMuted(true);
      });
    }
  };

  return <section className="fc-video-splash" aria-label="FanCircle opening intro">
    {active && <video ref={video} className="fc-video-splash-media" src={videoAsset.url} playsInline preload="auto" aria-label="Official FanCircle intro" />}
    <Button variant="ghost" size="icon" className="fc-video-splash-sound" aria-label={muted ? 'Turn intro sound on' : 'Mute intro sound'} title={muted ? 'Turn sound on' : 'Mute sound'} onClick={toggleSound}>{muted ? <VolumeX /> : <Volume2 />}</Button>
    <Button variant="ghost" className="fc-video-splash-skip" onClick={() => finish.current()}>Skip Intro</Button>
  </section>;
}