// How the companion moves: springs, expressions and flight paths. Pure maths, so it can be tested without a screen.
import type { CompanionState } from "./companion";

export type Spring = { x: number; v: number };
export const spring = (x = 0): Spring => ({ x, v: 0 });
/** One step of a damped spring. `k` is stiffness, `z` damping ratio (1 settles without overshoot). Long frames are split so it never explodes. */
export function step(s: Spring, target: number, k: number, z: number, dt: number) {
  const c = 2 * z * Math.sqrt(k); let left = Math.min(dt, .1);
  while (left > 0) { const h = Math.min(left, 1 / 120); s.v += ((target - s.x) * k - s.v * c) * h; s.x += s.v * h; left -= h; }
  return s.x;
}

/** Everything the face and body can express. Eyes: 1 open, 0 shut. `happy` bends shut eyes into arches. */
export type Pose = { eyeL: number; eyeR: number; lookX: number; lookY: number; yaw: number; pitch: number; roll: number; smile: number; mouth: number; open: number; happy: number; wave: number; big: number; glow: number; wobble: number; orbit: number; lift: number };
export const REST: Pose = { eyeL: 1, eyeR: 1, lookX: .1, lookY: .12, yaw: 0, pitch: 0, roll: -.13, smile: .8, mouth: 1, open: 0, happy: 0, wave: 0, big: 1, glow: .5, wobble: .5, orbit: 0, lift: 0 };

/** The pose a feeling aims for at a moment. `t` is seconds since it began, `now` a running clock, `level` loudness 0 to 1. */
export function poseFor(state: CompanionState, t: number, now: number, level: number, calm = false): Pose {
  const p = { ...REST }; const m = calm ? 0 : 1;
  switch (state) {
    case "idle": {
      // Looks somewhere new every few seconds, as a living thing does.
      const beat = Math.floor(now / 3.4), r = Math.sin(beat * 12.9898) * 43758.5453, a = r - Math.floor(r);
      p.lookX = (a - .5) * .9 * m + .05; p.lookY = (Math.sin(beat * 4.1) * .35) * m + .1; p.yaw = p.lookX * .22; p.roll = -.13 + Math.sin(now * .5) * .05 * m; break;
    }
    case "greeting": p.smile = 1.15; p.mouth = 1.2; p.open = .35; p.glow = .8; p.happy = t > .5 && t < 1.2 ? 1 : 0; if (p.happy) { p.eyeL = 0; p.eyeR = 0; } p.lift = Math.abs(Math.sin(t * 6)) * .16 * Math.exp(-t * 1.1) * m; p.roll = Math.sin(t * 5) * .14 * Math.exp(-t) * m - .08; p.wobble = 1; break;
    case "listening": p.eyeL = 1.12; p.eyeR = 1.12; p.lookX = 0; p.lookY = .2; p.roll = .1; p.pitch = -.06; p.smile = .45; p.mouth = .7; p.big = 1 + level * .11 * m; p.wobble = .5 + level * 2.4 * m; p.glow = .55 + level * .8; break;
    case "thinking": p.lookX = Math.sin(now * 1.7) * .8 * m; p.lookY = .55 + Math.sin(now * 2.6) * .2 * m; p.yaw = p.lookX * .3; p.pitch = .1; p.smile = .22; p.mouth = .55; p.orbit = 1; p.wobble = .9; p.glow = .75; break;
    case "speaking": p.open = Math.min(1, level * 1.25); p.mouth = .95 + level * .2; p.smile = .75; p.pitch = Math.sin(now * 3.1) * .05 * m; p.roll = -.1 + Math.sin(now * 1.3) * .07 * m; p.glow = .55 + level * .4; p.lookX = Math.sin(now * .8) * .25 * m; break;
    case "excited": p.happy = 1; p.eyeL = 0; p.eyeR = 0; p.smile = 1.2; p.mouth = 1.3; p.open = .75; p.lift = Math.abs(Math.sin(t * 7)) * .24 * Math.exp(-t * .55) * m; p.roll = Math.sin(t * 7) * .16 * Math.exp(-t * .6) * m; p.glow = 1; p.wobble = 1.8 * m + .4; break;
    case "success": p.happy = t < 1.3 ? 1 : 0; if (p.happy) { p.eyeL = 0; p.eyeR = 0; } p.smile = 1.2; p.mouth = 1.2; p.open = t < 1 ? .4 : 0; p.lift = Math.sin(Math.min(1, t / .5) * Math.PI) * .16 * m; p.glow = .95; p.wobble = 1; break;
    case "error": p.eyeL = 1.05; p.eyeR = .72; p.lookX = -.35; p.lookY = -.1; p.roll = .26; p.smile = -.18; p.mouth = .65; p.wave = 1; p.glow = .35; p.wobble = .3; break;
  }
  return p;
}

/** Eyelids for a wink, a blink or neither; multiplied into the pose. `t` seconds since it began. */
export function lids(kind: "wink" | "blink", t: number): { left: number; right: number; happy: number; done: boolean } {
  const length = kind === "wink" ? .62 : .2; if (t >= length || t < 0) return { left: 1, right: 1, happy: 0, done: t >= length };
  const edge = kind === "wink" ? .12 : .08, shut = 1 - Math.min(1, Math.min(t, length - t) / edge);
  return kind === "wink" ? { left: 1, right: shut, happy: 1 - shut, done: false } : { left: shut, right: shut, happy: 0, done: false };
}

export type Point = { x: number; y: number };
export type Screen = { w: number; h: number };
const curve = (a: number, b: number, c: number, d: number, t: number) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
export const LAP_SECONDS = 5.2;
/** A full flight round the screen with a loop in the middle, starting and ending where it was. `u` runs 0 to 1. */
export function lapPoint(home: Point, s: Screen, u: number): Point {
  const p = [[.86, .24], [.5, .13], [.13, .3], [.22, .62], [.52, .74], [.8, .6], [.66, .4], [.44, .47], [.5, .62], [.72, .68]].map(([x = 0, y = 0]) => ({ x: x * s.w, y: y * s.h }));
  const path = [home, ...p, home], n = path.length - 1, eased = u <= 0 ? 0 : u >= 1 ? 1 : u, at = Math.min(n - 1e-6, eased * n), i = Math.floor(at), f = at - i;
  const q = (k: number) => path[Math.max(0, Math.min(n, k))]!;
  return { x: curve(q(i - 1).x, q(i).x, q(i + 1).x, q(i + 2).x, f), y: curve(q(i - 1).y, q(i).y, q(i + 1).y, q(i + 2).y, f) };
}
/** Resting spots while it travels with the fan: along the sides, clear of the header and the tab bar, so it never parks over a card's words. */
export function perch(index: number, s: Screen): Point {
  const right = index % 2 === 0, spots = [.74, .3, .52, .2, .64, .42];
  return { x: right ? s.w - 38 : 38, y: Math.max(118, Math.min(s.h - 128, spots[index % spots.length]! * s.h)) };
}
/** Point on a soft arc from a to b, bowed toward the middle of the screen. */
export function arc(a: Point, b: Point, s: Screen, u: number): Point {
  const e = u < .5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2, c = { x: s.w / 2 + (a.x - b.x) * .12, y: (a.y + b.y) / 2 - 46 };
  return { x: (1 - e) ** 2 * a.x + 2 * (1 - e) * e * c.x + e * e * b.x, y: (1 - e) ** 2 * a.y + 2 * (1 - e) * e * c.y + e * e * b.y };
}
