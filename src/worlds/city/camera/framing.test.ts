import { describe, expect, it } from "vitest";
import { heroFraming } from "./framing";

describe("heroFraming", () => {
  it("moves the hero right of centre on wide screens, leaving the left to the copy", () => {
    const f = heroFraming(1440 / 900, 0);
    expect(f.x).toBeLessThanOrEqual(-0.15); // the view window slides left, so the scene shows further right
    expect(f.y).toBe(0);
  });
  it("lifts the hero into the top half on tall screens, leaving the bottom to the copy", () => {
    const f = heroFraming(390 / 844, 0);
    expect(f.x).toBe(0);
    expect(f.y).toBeGreaterThanOrEqual(0.12);
  });
  it("lets go as the reader leaves chapter 01, and is gone by station 0.6", () => {
    const at = (st: number) => heroFraming(1.6, st).x;
    expect(Math.abs(at(0.3))).toBeLessThan(Math.abs(at(0)));
    expect(Math.abs(at(0.3))).toBeGreaterThan(0);
    expect(heroFraming(1.6, 0.6)).toEqual({ x: 0, y: 0 });
    expect(heroFraming(0.46, 3)).toEqual({ x: 0, y: 0 });
  });
});
