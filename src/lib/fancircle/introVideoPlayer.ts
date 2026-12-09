// One shared <video> element for the FanCircle intro. Starting it inside the
// Enter FanCircle tap keeps the user gesture, which phones (iOS Safari, Android
// Chrome) require before they allow playback with sound.
let element: HTMLVideoElement | null = null;
let primed: Promise<void> | null = null;
let entryActive = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach(l => l());
// The whole intro, downloaded ahead of the tap. Phones then play it from memory
// instead of freezing on the first frame while a large file streams in.
let localSrc: string | null = null;
let warming: Promise<void> | null = null;

function playWithFallback(video: HTMLVideoElement): Promise<void> | null {
  const attempt = video.play();
  return attempt ? attempt.catch(() => { video.muted = true; return video.play(); }) : null;
}

/** Call while the visitor is still on the landing or password screen. */
export function warmIntroVideo(src: string): void {
  if (warming || localSrc || typeof fetch !== 'function' || typeof URL.createObjectURL !== 'function') return;
  warming = fetch(src)
    .then(response => { if (!response.ok) throw new Error('intro unavailable'); return response.blob(); })
    .then(blob => {
      localSrc = URL.createObjectURL(blob.type.startsWith('video/') ? blob : new Blob([blob], { type: 'video/mp4' }));
      const video = element;
      if (!video) return;
      if (!entryActive) { if (video.paused) { video.src = localSrc; video.load(); } return; }
      // Entry already started from the network and is still waiting for data:
      // continue the same playback from the downloaded copy.
      if (video.readyState >= 3 || video.ended) return;
      const resumeAt = video.currentTime;
      video.src = localSrc;
      video.addEventListener('loadedmetadata', () => { try { video.currentTime = resumeAt; } catch { /* starts from the top */ } }, { once: true });
      void playWithFallback(video)?.catch(() => undefined);
    })
    .catch(() => { warming = null; });
}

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
  const current = element.getAttribute('src');
  const wanted = localSrc ?? src;
  // Never swap the source under a playing entry; that would restart the intro.
  if (!current || (!entryActive && element.paused && current !== wanted)) element.src = wanted;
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
  primed = playWithFallback(video);
}

export function takePrimedPlayback(): Promise<void> | null {
  const p = primed;
  primed = null;
  return p;
}
