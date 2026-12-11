import { describe, expect, it } from "vitest";
import { WebRope } from "./WebRope";

const seg = (r: WebRope, i: number) => {
  const p = r.points;
  return Math.hypot(p[i * 3 + 3] - p[i * 3], p[i * 3 + 4] - p[i * 3 + 1], p[i * 3 + 5] - p[i * 3 + 2]);
};

describe("WebRope", () => {
  it("keeps every segment within 2 % of its length between two pins its own length apart", () => {
    const r = new WebRope(16, 10);
    r.pin([0, 0, 0], [10, 0, 0]);
    for (let i = 0; i < 120; i++) r.step(1 / 60);
    for (let i = 0; i < 15; i++) expect(Math.abs(seg(r, i) - 10 / 15) / (10 / 15)).toBeLessThan(0.02);
  });

  it("hangs its free end below the pinned one, the pinned end exactly on its pin", () => {
    const r = new WebRope(16, 10);
    r.pin([2, 5, -1], null);
    for (let i = 0; i < 200; i++) r.step(1 / 60);
    expect(r.points[15 * 3 + 1]).toBeLessThan(5);
    expect(Array.from(r.points.slice(0, 3))).toEqual([2, 5, -1]);
  });

  it("follows a pin that moves", () => {
    const r = new WebRope(8, 4);
    r.pin([0, 0, 0], [4, 0, 0]);
    for (let i = 0; i < 60; i++) r.step(1 / 60);
    r.pin([1, 2, 3], [5, 2, 3]);
    r.step(1 / 60);
    expect(Array.from(r.points.slice(0, 3))).toEqual([1, 2, 3]);
    expect(Array.from(r.points.slice(7 * 3, 7 * 3 + 3))).toEqual([5, 2, 3]);
  });
});
