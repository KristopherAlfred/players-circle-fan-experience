import { describe, expect, it } from "vitest";
import { createJoinBurst, JOIN_BUBBLE_COUNT, stepJoinBurst } from "@/lib/fancircle/circleJoinPhysics";

describe("circle join liquid physics", () => {
  it("bursts dozens of mixed image and glass bubbles upward and outward from the lens", () => {
    const bubbles = createJoinBurst(372, 760, 186, 540, 4);
    expect(bubbles).toHaveLength(JOIN_BUBBLE_COUNT);
    expect(bubbles.length).toBeGreaterThanOrEqual(30);
    expect(bubbles.every(bubble => bubble.x === 186 && bubble.y === 540)).toBe(true);
    expect(bubbles.every(bubble => bubble.vy < 0)).toBe(true);
    expect(bubbles.some(bubble => bubble.vx < 0) && bubbles.some(bubble => bubble.vx > 0)).toBe(true);
    expect(bubbles.some(bubble => bubble.textureIndex < 0) && bubbles.some(bubble => bubble.textureIndex >= 0)).toBe(true);
  });

  it("uses elastic collisions instead of letting bubbles pass through one another", () => {
    const bubbles = createJoinBurst(372, 760, 186, 540, 4).slice(0, 2);
    Object.assign(bubbles[0], { x: 100, y: 100, vx: 100, vy: 0, radius: 30 });
    Object.assign(bubbles[1], { x: 145, y: 100, vx: -100, vy: 0, radius: 30 });
    stepJoinBurst(bubbles, 1 / 60, 372, 760);
    expect(bubbles[0].vx).toBeLessThan(0);
    expect(bubbles[1].vx).toBeGreaterThan(0);
  });

  it("stays finite and gathers near the top after the initial momentum disperses", () => {
    const bubbles = createJoinBurst(372, 760, 186, 540, 4);
    for (let frame = 0; frame < 300; frame += 1) stepJoinBurst(bubbles, 1 / 60, 372, 760);
    expect(bubbles.every(bubble => Number.isFinite(bubble.x) && Number.isFinite(bubble.y))).toBe(true);
    expect(bubbles.every(bubble => bubble.x >= 0 && bubble.x <= 372)).toBe(true);
    expect(bubbles.reduce((sum, bubble) => sum + bubble.y, 0) / bubbles.length).toBeLessThan(190);
  });

  it("uses a stationary gathered state for reduced motion", () => {
    const bubbles = createJoinBurst(372, 760, 186, 540, 4, true);
    stepJoinBurst(bubbles, 1 / 60, 372, 760, true);
    expect(bubbles.every(bubble => bubble.x === bubble.targetX && bubble.y === bubble.targetY)).toBe(true);
    expect(bubbles.every(bubble => bubble.vx === 0 && bubble.vy === 0)).toBe(true);
  });
});
