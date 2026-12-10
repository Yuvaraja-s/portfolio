import { describe, expect, it } from "vitest";
import { bookmarkPath, noiseField } from "./bookmark";

describe("bookmarkPath", () => {
  it("cuts a half-round notch into the bottom edge at cx", () => {
    expect(bookmarkPath(200, 300, { cx: 100, r: 20 })).toBe("M0 0 H200 V300 H120 A20 20 0 0 0 80 300 H0 Z");
  });
});

describe("noiseField", () => {
  it("is the same for the same seed", () => {
    expect(noiseField(32, 7)).toEqual(noiseField(32, 7));
  });
  it("differs between seeds", () => {
    expect(noiseField(32, 7)).not.toEqual(noiseField(32, 8));
  });
  it("spans most of the 0–255 range", () => {
    const f = noiseField(64, 3);
    expect(Math.max(...f) - Math.min(...f)).toBeGreaterThan(150);
  });
  it("is smooth: neighbouring values stay close", () => {
    const n = 64, f = noiseField(n, 3);
    let worst = 0;
    for (let y = 0; y < n; y++) for (let x = 1; x < n; x++) worst = Math.max(worst, Math.abs(f[y * n + x] - f[y * n + x - 1]));
    expect(worst).toBeLessThan(40);
  });
});
