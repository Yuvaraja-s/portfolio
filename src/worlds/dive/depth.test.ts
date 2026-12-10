import { describe, expect, it } from "vitest";
import { depthAtStation, depthNorm, sceneY } from "./depth";
import { WATER_Y } from "./seaTheme";

describe("depthAtStation", () => {
  it("is each chapter's depth at its station", () => {
    expect(depthAtStation(0)).toBe(0);
    expect(depthAtStation(1)).toBe(-5);
    expect(depthAtStation(5)).toBe(-1500);
    expect(depthAtStation(8)).toBe(0);
  });
  it("is linear between two stations", () => {
    expect(depthAtStation(4.5)).toBe(-1050);
    expect(depthAtStation(7.5)).toBe(-2000);
  });
  it("clamps outside the path", () => {
    expect(depthAtStation(-1)).toBe(0);
    expect(depthAtStation(99)).toBe(0);
  });
});

describe("depthNorm", () => {
  it("is 0 at the surface and 1 at the seabed", () => {
    expect(depthNorm(0)).toBe(0);
    expect(depthNorm(-4000)).toBeCloseTo(1, 3);
  });
  it("grows with depth", () => expect(depthNorm(-200)).toBeGreaterThan(depthNorm(-40)));
});

describe("sceneY", () => {
  it("keeps the surface camera above the water", () => expect(sceneY(0)).toBe(0));
  it("puts -5 m just under the surface and the seabed far below", () => {
    expect(sceneY(-5)).toBeCloseTo(WATER_Y - 1.5, 5);
    expect(sceneY(-4000)).toBeCloseTo(WATER_Y - 70, 5);
  });
  it("goes down as depth grows", () => {
    expect(sceneY(-200)).toBeLessThan(sceneY(-40));
    expect(sceneY(-2)).toBeLessThan(sceneY(0));
    expect(sceneY(-2)).toBeGreaterThan(sceneY(-5));
  });
});
