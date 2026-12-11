import { describe, expect, it } from "vitest";
import { senseFrom } from "./sense";

const hero = { x: 0.1, y: -0.2 };

describe("senseFrom", () => {
  it("is 1 at the hero", () => {
    expect(senseFrom(hero, hero, 0.5)).toBe(1);
  });

  it("is 0 at the radius and beyond", () => {
    expect(senseFrom({ x: 0.6, y: -0.2 }, hero, 0.5)).toBe(0);
    expect(senseFrom({ x: -0.9, y: 0.8 }, hero, 0.5)).toBe(0);
  });

  it("is 0.25 at half the radius", () => {
    expect(senseFrom({ x: 0.1, y: 0.05 }, hero, 0.5)).toBeCloseTo(0.25, 10);
  });

  it("falls as the pointer moves away", () => {
    let last = Infinity;
    for (let d = 0; d <= 0.6; d += 0.05) {
      const v = senseFrom({ x: hero.x + d, y: hero.y }, hero, 0.5);
      expect(v).toBeLessThanOrEqual(last);
      last = v;
    }
  });
});

import { senseAlert, senseShake } from "./sense";

describe("senseShake", () => {
  it("never tilts the camera more than 0.4° and is still at sense 0", () => {
    const max = (0.4 * Math.PI) / 180;
    let peak = 0;
    for (let t = 0; t < 20; t += 0.013) {
      const [x, y] = senseShake(1, t);
      peak = Math.max(peak, Math.hypot(x, y));
      expect(senseShake(0, t)).toEqual([0, 0]);
    }
    expect(peak).toBeLessThanOrEqual(max + 1e-12);
    expect(peak).toBeGreaterThan(0.5 * max);
  });
});

describe("senseAlert", () => {
  it("turns on above 0.6 and off again below 0.5, not flickering between", () => {
    expect(senseAlert(0.61, false)).toBe(true);
    expect(senseAlert(0.59, false)).toBe(false);
    expect(senseAlert(0.55, true)).toBe(true);
    expect(senseAlert(0.49, true)).toBe(false);
  });
});
