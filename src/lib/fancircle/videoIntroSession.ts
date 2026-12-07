export const VIDEO_INTRO_SESSION_KEY = 'fancircle-final-intro-seen-v1';
let seenInMemory = false;

export function hasSeenVideoIntro(): boolean {
  try {
    return seenInMemory || window.sessionStorage.getItem(VIDEO_INTRO_SESSION_KEY) === '1';
  } catch {
    return seenInMemory;
  }
}

export function markVideoIntroSeen(): void {
  seenInMemory = true;
  try { window.sessionStorage.setItem(VIDEO_INTRO_SESSION_KEY, '1'); } catch { /* Storage can be unavailable in private browsing. */ }
}