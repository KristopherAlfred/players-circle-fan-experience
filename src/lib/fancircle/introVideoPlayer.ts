// One shared <video> element for the FanCircle intro. Starting it inside the
// Enter FanCircle tap keeps the user gesture, which phones (iOS Safari, Android
// Chrome) require before they allow playback with sound.
let element: HTMLVideoElement | null = null;
let primed: Promise<void> | null = null;
let entryActive = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach(l => l());

/** True from the Enter tap until the intro finishes; survives route remounts. */
export function isIntroEntryActive(): boolean { return entryActive; }
export function subscribeIntroEntry(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
export function endIntroEntry(): void {
  element?.pause();
  if (!entryActive) return;
  entryActive = false;
  notify();
}

export function getIntroVideo(src: string): HTMLVideoElement {
  if (!element) {
    element = document.createElement('video');
    element.className = 'fc-video-splash-media';
    element.playsInline = true;
    element.setAttribute('playsinline', '');
    element.setAttribute('webkit-playsinline', '');
    element.preload = 'auto';
    element.disablePictureInPicture = true;
    element.setAttribute('disableremoteplayback', '');
    element.setAttribute('controlslist', 'nodownload nofullscreen noremoteplayback noplaybackrate');
    element.setAttribute('aria-label', 'Official FanCircle intro');
    element.addEventListener('contextmenu', e => e.preventDefault());
  }
  if (element.getAttribute('src') !== src) element.src = src;
  return element;
}

/** Call synchronously from the Enter tap. */
export function primeIntroVideo(src: string): void {
  const video = getIntroVideo(src);
  // Safari needs a visible, connected video in the actual tap, not a detached
  // element that is moved into the splash after navigation.
  const host = document.querySelector<HTMLElement>('.fc-device-screen > .fc-video-splash');
  if (host) {
    host.hidden = false;
    if (video.parentElement !== host) host.appendChild(video);
  }
  entryActive = true;
  notify();
  try { video.currentTime = 0; } catch { /* not loaded yet */ }
  video.muted = false;
  video.volume = 1;
  const attempt = video.play();
  primed = attempt ? attempt.catch(() => { video.muted = true; return video.play(); }) : null;
}

export function takePrimedPlayback(): Promise<void> | null {
  const p = primed;
  primed = null;
  return p;
}
