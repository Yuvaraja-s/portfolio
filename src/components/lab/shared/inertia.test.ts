import { describe, expect, it } from "vitest";
import { decay, projectedRest, snapTo } from "./inertia";

describe("inertia", () => {
  it("projects where an exponentially decaying throw comes to rest", () => {
    expect(projectedRest(0, 90, 3)).toBe(30);
    expect(projectedRest(10, -60, 3)).toBe(-10);
  });

  it("snaps to the nearest multiple of the step", () => {
    expect(snapTo(50, 45)).toBe(45);
    expect(snapTo(-70, 45)).toBe(-90);
    expect(snapTo(0, 45)).toBe(0);
  });

  it("decays velocity as v·e^(−friction·dt)", () => {
    expect(decay(100, 3, 0)).toBe(100);
    expect(decay(100, 3, 1)).toBeCloseTo(100 * Math.exp(-3));
  });
});
