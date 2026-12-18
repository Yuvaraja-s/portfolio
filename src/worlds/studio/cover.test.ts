import { describe, expect, it } from "vitest";
import { coverUV, pinToScreen } from "./cover";

const A = 16 / 9;

describe("coverUV", () => {
  it("is the identity when the view has the frame's aspect", () => {
    const c = coverUV(1600, 900, A);
    expect(c.scale[0]).toBeCloseTo(1, 9);
    expect(c.scale[1]).toBeCloseTo(1, 9);
    expect(c.offset).toEqual([0, 0]);
  });
  it("crops the sides of a narrower view around the focus", () => {
    const c = coverUV(1440, 900, A);
    expect(c.scale[0]).toBeCloseTo(0.9, 9);
    expect(c.scale[1]).toBe(1);
    expect(c.offset[0]).toBeCloseTo(0.05, 9);
    expect(c.offset[1]).toBe(0);
  });
  it("follows focusX on a phone", () => {
    const c = coverUV(390, 844, A, 0.6);
    const sx = 390 / (844 * A);
    expect(c.scale[0]).toBeCloseTo(sx, 9);
    expect(c.offset[0]).toBeCloseTo((1 - sx) * 0.6, 9);
  });
  it("crops top and bottom of a wider view", () => {
    const c = coverUV(2560, 1080, A);
    expect(c.scale[0]).toBe(1);
    expect(c.scale[1]).toBeCloseTo((2560 / A) > 1080 ? 1080 / (2560 / A) : 1, 9);
    expect(c.offset[1]).toBeCloseTo((1 - c.scale[1]) / 2, 9);
  });
});

describe("pinToScreen", () => {
  it("round-trips through the cover transform at any view size", () => {
    let seed = 11;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let k = 0; k < 300; k++) {
      const w = 320 + rnd() * 2240;
      const h = 320 + rnd() * 1400;
      const fx = rnd();
      const fy = rnd();
      const pt: [number, number] = [rnd(), rnd()];
      const [x, y] = pinToScreen(pt, w, h, A, fx, fy);
      const { scale, offset } = coverUV(w, h, A, fx, fy);
      // sample the UV transform at that pixel: it must land back on the frame point
      const u = (x / w) * scale[0] + offset[0];
      const v = (y / h) * scale[1] + offset[1];
      expect(Math.abs(u - pt[0]) * w / scale[0]).toBeLessThan(0.5);
      expect(Math.abs(v - pt[1]) * h / scale[1]).toBeLessThan(0.5);
    }
  });
  it("puts the frame centre at the screen centre with a centred focus", () => {
    const [x, y] = pinToScreen([0.5, 0.5], 390, 844, A);
    expect(x).toBeCloseTo(195, 9);
    expect(y).toBeCloseTo(422, 9);
  });
});
