import { describe, expect, it } from "vitest";
import { grainAt, parseGrains, pourAt } from "./grains";
import { portraitRect } from "../../../lib/portraitRect";

describe("parseGrains", () => {
  it("reads x, y, z, tone per grain", () => {
    const src = new Float32Array([0.1, 0.2, 0.03, 0.4, -0.5, 0.9, -0.1, 1, 0, -1, 0.15, 0]);
    const g = parseGrains(src.buffer);
    expect(g.count).toBe(3);
    expect(Array.from(g.pos.slice(3, 6)).map((v) => +v.toFixed(5))).toEqual([-0.5, 0.9, -0.1]);
    expect(Array.from(g.tone).map((v) => +v.toFixed(5))).toEqual([0.4, 1, 0]);
  });
});

describe("grainAt", () => {
  const base: [number, number, number] = [0.2, -0.4, 0.05];
  it("is the grain's home at 0 and its scattered place at 1", () => {
    expect(grainAt(base, 0.37, 0)).toEqual(base);
    const out = grainAt(base, 0.37, 1);
    expect(out[1]).toBeGreaterThan(base[1] + 1);
  });
  it("depends only on the scatter amount, so it reverses exactly", () => {
    const a = grainAt(base, 0.81, 0.4);
    grainAt(base, 0.81, 0.9);
    expect(grainAt(base, 0.81, 0.4)).toEqual(a);
  });
});

describe("pourAt", () => {
  it("starts below and lands home by the end of the pour", () => {
    expect(pourAt(0, 0.5)).toBeLessThan(-1);
    expect(pourAt(1, 0.9)).toBe(0);
  });
});

describe("portraitRect", () => {
  it("stands the portrait on the bottom of the view, centred, in the photo's aspect", () => {
    const r = portraitRect(1440, 900, 0.8422);
    expect(r.top + r.height).toBeCloseTo(900, 6);
    expect(r.left + r.width / 2).toBeCloseTo(720, 6);
    expect(r.width / r.height).toBeCloseTo(0.8422, 6);
    expect(r.height).toBeLessThanOrEqual(900);
  });
  it("fits a phone's width", () => {
    const r = portraitRect(390, 844, 0.8422);
    expect(r.width).toBeLessThanOrEqual(390);
  });
});
