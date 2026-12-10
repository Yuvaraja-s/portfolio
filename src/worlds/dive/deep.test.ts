import { describe, expect, it } from "vitest";
import { FLOOR_Y, arrivedAt, bubbleAmount, floorHeight, lightLayout, skyLift, stationDamping } from "./deep";
import { sceneY } from "./depth";

describe("pressure", () => {
  it("moves the camera 30 % slower between projects (5) and education (7)", () => {
    expect(stationDamping(0)).toBe(3);
    expect(stationDamping(4)).toBe(3);
    expect(stationDamping(5)).toBeCloseTo(2.1);
    expect(stationDamping(6.5)).toBeCloseTo(2.1);
    expect(stationDamping(7)).toBeCloseTo(2.1);
    expect(stationDamping(7.5)).toBe(3);
  });
  it("reports an arrival once, at stations 5–7 only", () => {
    expect(arrivedAt(4.995, null)).toBe(5);
    expect(arrivedAt(7.01, 6)).toBe(7);
    expect(arrivedAt(6.005, 6)).toBeNull();
    expect(arrivedAt(5.5, null)).toBeNull();
    expect(arrivedAt(4, null)).toBeNull();
    expect(arrivedAt(8, null)).toBeNull();
  });
});

describe("the seabed", () => {
  it("sits 2 below the seabed depth", () => {
    expect(FLOOR_Y).toBeCloseTo(sceneY(-4000) - 2);
  });
  it("is rough but stays near the floor level, the same every time", () => {
    const a = floorHeight(3, -140);
    expect(floorHeight(3, -140)).toBe(a);
    expect(Math.abs(a - FLOOR_Y)).toBeLessThanOrEqual(3);
    expect(floorHeight(-20, -180)).not.toBeCloseTo(a, 2);
  });
});

describe("project lights", () => {
  const spots = lightLayout(11);
  it("gives every project a fixed spot", () => {
    expect(spots).toHaveLength(11);
    expect(lightLayout(11)).toEqual(spots);
  });
  it("scatters them on the floor ahead of and below the projects stop, apart from each other", () => {
    for (const [x, z] of spots) {
      expect(Math.abs(x)).toBeLessThanOrEqual(14);
      expect(z).toBeLessThanOrEqual(-122);
      expect(z).toBeGreaterThanOrEqual(-150);
    }
    for (let i = 0; i < spots.length; i++)
      for (let j = i + 1; j < spots.length; j++)
        expect(Math.hypot(spots[i][0] - spots[j][0], spots[i][1] - spots[j][1])).toBeGreaterThanOrEqual(3);
  });
});

describe("surfacing", () => {
  it("streams bubbles only on the way up from the seabed (7 → 8)", () => {
    expect(bubbleAmount(6.5)).toBe(0);
    expect(bubbleAmount(7)).toBe(0);
    expect(bubbleAmount(7.5)).toBe(1);
    expect(bubbleAmount(8)).toBe(0);
  });
  it("makes the surfaced sky 10 % brighter than at the top", () => {
    expect(skyLift(0)).toBe(1);
    expect(skyLift(4)).toBe(1);
    expect(skyLift(8)).toBeCloseTo(1.1);
  });
});
