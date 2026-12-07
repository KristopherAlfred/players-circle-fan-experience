import { describe, expect, it } from 'vitest';
import { INTRO_DURATION, introBeat, progress } from '@/lib/fancircle/cinematicTimeline';
describe('isolated cinematic intro timeline', () => {
  it('uses the requested seven durations totaling 9.3 seconds', () => { expect(INTRO_DURATION).toBe(9.3); expect(introBeat(9.29)).toBe(6); expect(introBeat(9.3)).toBe(7); });
  it('keeps global connections after the 1.5 second Earth rise', () => { expect(introBeat(1.49)).toBe(0); expect(introBeat(1.5)).toBe(1); });
  it('reserves the full orbit before the late pin reveal', () => { expect(introBeat(5.5)).toBe(4); expect(introBeat(7.29)).toBe(4); expect(introBeat(7.3)).toBe(5); });
  it('reveals welcome only after logo landing', () => { expect(progress(8.29, 8.3, 9.15)).toBe(0); expect(progress(9.15, 8.3, 9.15)).toBe(1); });
});
