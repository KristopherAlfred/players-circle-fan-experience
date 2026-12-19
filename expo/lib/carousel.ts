// The website's Home carousel numbers (src/components/fancircle/FanHome.tsx and lib/fancircle/homeScreen.ts), kept identical here.
export const SIDE_X = 156; // how far a side panel stands from the centre
export const STEP = 142; // finger travel, in px, that moves the carousel by one card
export const DWELL = 3800; // ms the carousel rests on a card before sliding to the next one
export const GLIDE_MS = 2100; // the phone glides slower than the website's 1150 (owner request)
export const SPRING = { stiffness: 190, damping: 26, mass: 0.9 } as const;
export const STAGE = { height: 324, perspective: 760, originY: "46%" } as const;
// Where a panel sits for each distance from the centre: -2 (out of sight left) … 0 (front) … 2 (out of sight right).
export const AT = {
  x: [-SIDE_X * 1.9, -SIDE_X, 0, SIDE_X, SIDE_X * 1.9],
  rotateY: [-62, -49, 0, 49, 62],
  width: [96, 112, 212, 112, 96],
  height: [250, 282, 312, 282, 250],
  y: [22, 13, 0, 13, 22],
};

/** A value between the five stops for a distance from the centre. */
export function mix(d: number, values: number[]): number {
  "worklet";
  const at = Math.min(3, Math.max(0, Math.floor(d + 2)));
  const t = d + 2 - at;
  return values[at] + (values[at + 1] - values[at]) * t;
}

/** How far a card is from the centre, the short way round the loop. */
export function carouselOffset(index: number, position: number, count: number): number {
  "worklet";
  const d = (((index - position) % count) + count) % count;
  return d > count / 2 ? d - count : d;
}

/** Where a released swipe settles: it carries on with its speed (cards per second), then lands on a card; a deliberate drag turns at least one card and tiny slow movements settle back. */
export function carouselSnap(from: number, position: number, velocity = 0): number {
  "worklet";
  const start = Math.round(from);
  const end = position + (Math.abs(velocity) > 1 ? velocity * 0.25 : 0);
  const moved = end - from;
  if (Math.abs(moved) <= 0.16) return start;
  const target = Math.round(end);
  return target === start ? start + Math.sign(moved) : target;
}
