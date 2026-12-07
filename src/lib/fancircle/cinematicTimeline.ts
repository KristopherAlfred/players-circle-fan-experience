export const INTRO_DURATION = 9.3;
export const INTRO_BEATS = [0, 1.5, 3, 4.5, 5.5, 7.3, 8.3, 9.3] as const;
export const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
export const progress = (time: number, start: number, end: number) => clamp01((time - start) / (end - start));
export const smooth = (n: number) => { const t = clamp01(n); return t * t * (3 - 2 * t); };
export function introBeat(time: number) {
  if (time >= INTRO_DURATION) return 7;
  return Math.max(0, INTRO_BEATS.findIndex((end, index) => index > 0 && time < end) - 1);
}