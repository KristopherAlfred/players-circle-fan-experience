import { describe, expect, it } from "vitest";
import { tiltFor, tiltRange } from "@/components/fancircle/glassTilt";

describe("shared card tilt", () => {
  const box = { left: 100, top: 200, width: 200, height: 300 };
  it("rests flat at the centre and leans toward the pointer", () => {
    const mid = tiltFor(box, 200, 350);
    expect(mid.rx).toBeCloseTo(0); expect(mid.ry).toBeCloseTo(0);
    const corner = tiltFor(box, 300, 200);
    expect(corner.ry).toBeCloseTo(tiltRange(200)); expect(corner.rx).toBeCloseTo(tiltRange(200));
    expect(tiltFor(box, 100, 500).ry).toBeCloseTo(-tiltRange(200));
  });
  it("never tilts past the range, even outside the card", () => {
    expect(tiltFor(box, 900, -50).ry).toBeCloseTo(tiltRange(200));
    expect(tiltRange(120)).toBe(8); expect(tiltRange(340)).toBeLessThan(4.2); expect(tiltRange(2000)).toBe(2.5);
  });
});
