import { describe, expect, it } from "vitest";
import { AVENUES, HERO_ROOF, layoutSkyline, type Tower } from "./skyline";
import { ROOF_SIZE, ROOF_Y, sampleCamera } from "./choreography";

const O = { radius: 420, count: 600, block: 60, street: 14 };
const city = layoutSkyline(7, O);

describe("layoutSkyline", () => {
  it("is deterministic per seed", () => {
    expect(layoutSkyline(7, O)).toEqual(city);
    expect(layoutSkyline(8, O)).not.toEqual(city);
  });

  it("starts with the hero's roof and respects the count", () => {
    expect(city[0]).toEqual(HERO_ROOF);
    expect(HERO_ROOF).toMatchObject({ x: 0, z: 0, h: ROOF_Y, w: ROOF_SIZE, d: ROOF_SIZE });
    expect(city.length).toBeLessThanOrEqual(O.count);
    expect(layoutSkyline(7, { ...O, count: 50 }).length).toBeLessThanOrEqual(50);
    expect(city.length).toBeGreaterThan(O.count / 2);
  });

  it("never overlaps two footprints", () => {
    const hit = (a: Tower, b: Tower) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.z - b.z) < (a.d + b.d) / 2;
    const pairs: [number, number][] = [];
    for (let i = 0; i < city.length; i++) for (let j = i + 1; j < city.length; j++) if (hit(city[i], city[j])) pairs.push([i, j]);
    expect(pairs).toEqual([]);
  });

  it("keeps every footprint off the streets", () => {
    const half = O.street / 2;
    const crosses = (lo: number, hi: number) => {
      // street centrelines sit at (k + ½)·block
      for (let k = Math.floor(lo / O.block - 1); k <= Math.ceil(hi / O.block + 1); k++) {
        const c = (k + 0.5) * O.block;
        if (hi > c - half && lo < c + half) return true;
      }
      return false;
    };
    const bad = city.filter((t) => crosses(t.x - t.w / 2, t.x + t.w / 2) || crosses(t.z - t.d / 2, t.z + t.d / 2));
    expect(bad).toEqual([]);
    expect(AVENUES.length).toBeGreaterThan(0);
    for (const a of AVENUES) expect(((a.x ?? a.z)! / O.block - 0.5) % 1).toBeCloseTo(0, 6);
  });

  it("keeps heights in 20–220 m, tallest in the midtown band", () => {
    expect(city.every((t) => t.h >= 20 && t.h <= 220)).toBe(true);
    const mean = (ts: Tower[]) => ts.reduce((n, t) => n + t.h, 0) / ts.length;
    const mid = city.filter((t) => Math.abs(t.x) < O.radius / 3);
    const edge = city.filter((t) => Math.abs(t.x) > (2 * O.radius) / 3);
    expect(mean(mid)).toBeGreaterThan(mean(edge));
  });

  it("never puts a tower round the city camera's path", () => {
    const m = 2;
    const cam = sampleCamera(0.02).filter((s) => s.set === 0);
    // The hero's own roof is the one the camera stands on; choreography.test checks it is never inside it.
    const inside = city.slice(1).flatMap((t) =>
      cam.filter(({ pos: [x, y, z] }) => Math.abs(x - t.x) < t.w / 2 + m && Math.abs(z - t.z) < t.d / 2 + m && y < t.h + m).map((s) => ({ t, at: s.t })),
    );
    expect(inside).toEqual([]);
  });
});
