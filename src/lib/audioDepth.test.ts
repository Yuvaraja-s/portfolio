import { describe, expect, it } from "vitest";
import { cutoffFor, humFor } from "./audioDepth";

describe("cutoffFor", () => {
  it("is open at the surface and closed down to 500 Hz on the seabed", () => {
    expect(cutoffFor(0)).toBe(18000);
    expect(cutoffFor(1)).toBe(500);
  });
  it("closes exponentially, steadily with depth", () => {
    expect(cutoffFor(0.5)).toBeLessThan(cutoffFor(0.25));
    expect(cutoffFor(0.5)).toBeCloseTo(Math.sqrt(18000 * 500));
  });
  it("clamps outside 0..1", () => {
    expect(cutoffFor(-1)).toBe(18000);
    expect(cutoffFor(2)).toBe(500);
  });
});

describe("humFor", () => {
  it("is silent in the shallows and rises to 0.04 at the seabed", () => {
    expect(humFor(0.2)).toBe(0);
    expect(humFor(0.4)).toBe(0);
    expect(humFor(0.7)).toBeGreaterThan(0);
    expect(humFor(0.7)).toBeLessThan(humFor(0.9));
    expect(humFor(1)).toBeCloseTo(0.04);
  });
});
