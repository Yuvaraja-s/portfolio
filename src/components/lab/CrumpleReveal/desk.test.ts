import { describe, expect, it } from "vitest";
import { ballLayout } from "./desk";

describe("ballLayout", () => {
  it("is deterministic for a seed, in bounds and spaced by minGap", () => {
    const l = ballLayout(5, 7, { w: 10, h: 6 }, 1.6);
    expect(l).toHaveLength(5);
    expect(l).toEqual(ballLayout(5, 7, { w: 10, h: 6 }, 1.6));
    for (const a of l) {
      expect(Math.abs(a.x)).toBeLessThanOrEqual(5);
      expect(Math.abs(a.y)).toBeLessThanOrEqual(3);
      for (const b of l) if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(1.6);
    }
  });

  it("differs between seeds", () => {
    expect(ballLayout(5, 7, { w: 10, h: 6 }, 1.6)).not.toEqual(ballLayout(5, 8, { w: 10, h: 6 }, 1.6));
  });
});
