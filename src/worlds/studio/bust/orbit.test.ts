import { describe, expect, it } from "vitest";
import { orbitAt } from "./orbit";
import { stackLayers } from "../../../data/resume";

const G = stackLayers.length;

describe("orbitAt", () => {
  it("turns one full orbit across the chapter", () => {
    expect(orbitAt(0, G).yaw).toBe(0);
    expect(orbitAt(1, G).yaw).toBeCloseTo(2 * Math.PI, 12);
  });
  it("eases in and out and never turns back", () => {
    let prev = -1;
    for (let t = 0; t <= 1.0001; t += 0.01) {
      const y = orbitAt(t, G).yaw;
      expect(y).toBeGreaterThanOrEqual(prev);
      prev = y;
    }
    expect(orbitAt(0.01, G).yaw).toBeLessThan(0.01 * 2 * Math.PI);
  });
  it("puts every skill group up exactly once, in order, at equal turns", () => {
    const seen: number[] = [];
    for (let t = 0; t <= 1.0001; t += 0.002) {
      const k = orbitAt(t, G).key;
      if (seen[seen.length - 1] !== k) seen.push(k);
    }
    expect(seen).toEqual(Array.from({ length: G }, (_, i) => i));
  });
  it("clamps outside the chapter", () => {
    expect(orbitAt(-1, G)).toEqual(orbitAt(0, G));
    expect(orbitAt(2, G)).toEqual(orbitAt(1, G));
  });
});
