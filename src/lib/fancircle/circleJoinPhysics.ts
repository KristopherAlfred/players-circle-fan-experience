/** Browser-safe, renderer-independent liquid bubble simulation for the circle join. */
export type JoinPhase = "rest" | "burst" | "leaving" | "done";

export type JoinVisualSignal = {
  phase: JoinPhase;
  progress: number;
  lensX: number;
  velocity: number;
  dragging: boolean;
  burstId: number;
};

export type JoinBubble = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  targetX: number;
  targetY: number;
  textureIndex: number;
  age: number;
  seed: number;
};

export const JOIN_BUBBLE_COUNT = 38;

function random(seed: number) {
  let value = seed >>> 0;
  return () => {
    value += 0x6d2b79f5;
    let n = value;
    n = Math.imul(n ^ (n >>> 15), n | 1);
    n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
  };
}

/** A deterministic, powerful upward fan: glass, team marks and the sample fan portrait share the burst. */
export function createJoinBurst(width: number, height: number, originX: number, originY: number, textureCount: number, reduced = false, seed = 41): JoinBubble[] {
  const next = random(seed);
  return Array.from({ length: JOIN_BUBBLE_COUNT }, (_, index) => {
    const radius = 10 + next() * 18 + (index % 9 === 0 ? 10 : 0);
    const columns = 8;
    const row = Math.floor(index / columns);
    const column = index % columns;
    const targetX = ((column + .5) / columns) * width + (next() - .5) * 18;
    const targetY = 4 + radius * .38 + row * 38 + next() * 12;
    const angle = -Math.PI * (.13 + next() * .74);
    const speed = 390 + next() * 470;
    const textureIndex = index % 4 === 1 || textureCount === 0 ? -1 : index % textureCount;
    return {
      x: reduced ? targetX : originX,
      y: reduced ? targetY : originY,
      vx: reduced ? 0 : Math.cos(angle) * speed,
      vy: reduced ? 0 : Math.sin(angle) * speed - 110,
      radius,
      targetX,
      targetY: Math.min(targetY, Math.min(190, height * .28)),
      textureIndex,
      age: 0,
      seed: next() * Math.PI * 2,
    };
  });
}

function collide(a: JoinBubble, b: JoinBubble) {
  let dx = b.x - a.x;
  let dy = b.y - a.y;
  let distance = Math.hypot(dx, dy);
  const minimum = (a.radius + b.radius) * .88;
  if (distance >= minimum) return;
  if (distance < .001) {
    dx = .01;
    dy = -.01;
    distance = Math.hypot(dx, dy);
  }
  const nx = dx / distance;
  const ny = dy / distance;
  const overlap = (minimum - distance) * .5;
  a.x -= nx * overlap;
  a.y -= ny * overlap;
  b.x += nx * overlap;
  b.y += ny * overlap;
  const relative = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
  if (relative >= 0) return;
  const impulse = -relative * .84;
  a.vx -= nx * impulse;
  a.vy -= ny * impulse;
  b.vx += nx * impulse;
  b.vy += ny * impulse;
}

/** One fixed-step update: momentum, drag, buoyant springs, wall bounces and elastic circle collisions. */
export function stepJoinBurst(bubbles: JoinBubble[], dt: number, width: number, height: number, reduced = false) {
  if (reduced) {
    bubbles.forEach(bubble => {
      bubble.x = bubble.targetX;
      bubble.y = bubble.targetY;
      bubble.vx = 0;
      bubble.vy = 0;
    });
    return;
  }
  const step = Math.max(0, Math.min(dt, .05));
  for (const bubble of bubbles) {
    bubble.age += step;
    const gathering = Math.max(0, Math.min(1, (bubble.age - .28) * 2.2));
    const spring = 5.8 * gathering;
    bubble.vx += (bubble.targetX - bubble.x) * spring * step;
    bubble.vy += ((bubble.targetY - bubble.y) * spring - 36 * (1 - gathering)) * step;
    const drag = Math.exp(-(1.1 + gathering * 2.25) * step);
    bubble.vx *= drag;
    bubble.vy *= drag;
    bubble.x += bubble.vx * step;
    bubble.y += bubble.vy * step;
    const left = bubble.radius * .72;
    const right = width - bubble.radius * .72;
    if (bubble.x < left) { bubble.x = left; bubble.vx = Math.abs(bubble.vx) * .76; }
    if (bubble.x > right) { bubble.x = right; bubble.vx = -Math.abs(bubble.vx) * .76; }
    const top = -bubble.radius * .4;
    if (bubble.y < top) { bubble.y = top; bubble.vy = Math.abs(bubble.vy) * .7; }
    const bottom = height - bubble.radius;
    if (bubble.y > bottom) { bubble.y = bottom; bubble.vy = -Math.abs(bubble.vy) * .65; }
  }
  for (let i = 0; i < bubbles.length; i += 1) {
    for (let j = i + 1; j < bubbles.length; j += 1) collide(bubbles[i], bubbles[j]);
  }
}
