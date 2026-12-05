/** Pure globe motion rules, shared by the renderer and regression tests. */
export const GLOBE_IDLE_MS = 2200;
export const GLOBE_ORBIT_SPEED = 0.16;
export type GlobeRotation = { x: number; y: number; vx: number; vy: number };
export type GlobeAnchor = { x: number; y: number; phase: number };

export function stepGlobeMotion(
  rot: GlobeRotation,
  dt: number,
  idle: boolean,
  reducedMotion: boolean,
  anchor: GlobeAnchor | null,
) {
  rot.x += rot.vx * dt;
  rot.y += rot.vy * dt;
  const damping = Math.exp(-1.9 * dt);
  rot.vx *= damping;
  rot.vy *= damping;
  if (!idle || reducedMotion) return;
  // Resume even if a drag left inertia behind; it must not gate automatic orbit.
  if (anchor) {
    anchor.phase += dt * 0.75;
    rot.y += (anchor.y + Math.sin(anchor.phase) * 0.18 - rot.y) * (1 - Math.exp(-2.5 * dt));
    rot.x += (anchor.x - rot.x) * (1 - Math.exp(-1.5 * dt));
  } else {
    rot.y += dt * GLOBE_ORBIT_SPEED;
  }
}