import { beforeEach, describe, expect, it } from 'vitest';
import { hasSeenVideoIntro, markVideoIntroSeen, resetVideoIntroForEntry, VIDEO_INTRO_SESSION_KEY } from '@/lib/fancircle/videoIntroSession';

beforeEach(() => resetVideoIntroForEntry());
describe('explicit FanCircle entry replay', () => {
  it('allows every entry even after repeated completed intros in the same session', () => {
    for (let entry = 0; entry < 3; entry++) {
      markVideoIntroSeen();
      expect(hasSeenVideoIntro()).toBe(true);
      resetVideoIntroForEntry();
      expect(hasSeenVideoIntro()).toBe(false);
      expect(window.sessionStorage.getItem(VIDEO_INTRO_SESSION_KEY)).toBeNull();
    }
  });
});