import { describe, expect, it } from "vitest";
import { CAM, pick, rollAt, slotCount, wallLayout } from "./layout";

/** Where slot k's centre lands on screen (NDC), or null if it is behind the camera. */
function project(k: number, n: number, roll: number): [number, number] | null {
  const { pos } = wallLayout(n)[k];
  const a = Math.atan2(pos[0], -pos[2]) - roll;
  const r = Math.hypot(pos[0], pos[2]);
  const x = r * Math.sin(a);
  const z = -r * Math.cos(a);
  if (z >= -0.01) return null;
  const t = Math.tan(CAM.fov / 2);
  return [x / -z / (t * CAM.aspect), pos[1] / -z / t];
}

describe("wallLayout", () => {
  it("puts 24 screens at distinct places, all 9 from the axis", () => {
    const s = wallLayout(24);
    expect(s).toHaveLength(24);
    expect(new Set(s.map((x) => x.pos.map((v) => v.toFixed(3)).join())).size).toBe(24);
    for (const x of s) expect(Math.hypot(x.pos[0], x.pos[2])).toBeCloseTo(9, 9);
  });
  it("turns each screen to face the axis", () => {
    for (const { pos, rotY } of wallLayout(24)) {
      // the plane's normal (0,0,1) rotated by rotY points back toward the axis
      const nx = Math.sin(rotY);
      const nz = Math.cos(rotY);
      expect(nx * -pos[0] + nz * -pos[2]).toBeGreaterThan(8.9);
    }
  });
});

describe("pick", () => {
  it("returns the slot under the pointer at any roll", () => {
    const n = 24;
    let checked = 0;
    for (const roll of [0, rollAt(0.3), rollAt(0.7), rollAt(1)]) {
      for (let k = 0; k < n; k++) {
        const p = project(k, n, roll);
        if (!p || Math.abs(p[0]) > 1 || Math.abs(p[1]) > 1) continue;
        expect(pick(p[0], p[1], roll, n)).toBe(k);
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(8);
  });
  it("misses between rows and above the wall", () => {
    const p = project(1, 24, 0)!;
    const q = project(0, 24, 0)!;
    expect(pick(p[0], (p[1] + q[1]) / 2, 0, 24)).toBeNull();
    expect(pick(0, 0.999, 0, 24)).toBeNull();
  });
});

describe("rollAt and slotCount", () => {
  it("rolls from 0, only forward, and stops at its end", () => {
    expect(rollAt(0)).toBe(0);
    let prev = -1;
    for (let t = 0; t <= 1.0001; t += 0.05) {
      expect(rollAt(t)).toBeGreaterThanOrEqual(prev);
      prev = rollAt(t);
    }
    expect(rollAt(1.5)).toBe(rollAt(1));
  });
  it("repeats the projects to fill at least 24 screens", () => {
    expect(slotCount(5)).toBe(25);
    expect(slotCount(8)).toBe(24);
    expect(slotCount(30)).toBe(30);
  });
});
