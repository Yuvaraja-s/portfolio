import { describe, expect, it } from "vitest";
import { createStrap, end, face, flickSpin, flipSpin, stepSpin, stepStrap, type Spin, type Vec3 } from "./strap";

const L = 1.4;
const A: Vec3 = [0, 2, 0];
const run = (s: ReturnType<typeof createStrap>, secs: number, each?: () => void) => {
  for (let i = 0; i < Math.round(secs * 60); i++) {
    stepStrap(s, A, 1 / 60);
    each?.();
  }
};
const offPi = (a: number) => Math.abs(a - Math.round(a / Math.PI) * Math.PI);

describe("strap", () => {
  it("hangs at rest", () => {
    const s = createStrap(14, L, A);
    run(s, 5);
    const e = end(s);
    expect(Math.hypot(e[0] - A[0], e[1] - (A[1] - L), e[2] - A[2])).toBeLessThan(0.02 * L);
    for (let i = 0; i < s.n - 1; i++) {
      const d = Math.hypot(s.p[i * 3 + 3] - s.p[i * 3], s.p[i * 3 + 4] - s.p[i * 3 + 1], s.p[i * 3 + 5] - s.p[i * 3 + 2]);
      expect(Math.abs(d - s.seg) / s.seg).toBeLessThan(0.01);
    }
  });
  it("swings and settles", () => {
    const s = createStrap(14, L, A);
    run(s, 2);
    s.held = [A[0] + 0.5 * L, A[1] - 0.8 * L, 0];
    run(s, 1);
    s.held = null;
    let crossed = false;
    run(s, 2, () => { if (end(s)[0] < A[0]) crossed = true; });
    expect(crossed).toBe(true);
    run(s, 10);
    expect(Math.abs(end(s)[0] - A[0])).toBeLessThan(0.01 * L);
  });
  it("cancel settles", () => {
    const s = createStrap(14, L, A);
    run(s, 1);
    s.held = [A[0] + 0.4, A[1] - 1, 0];
    s.held = null;
    run(s, 6);
    const e = end(s);
    expect(Math.hypot(e[0] - A[0], e[1] - (A[1] - L))).toBeLessThan(0.02 * L);
  });
});

describe("pass spin", () => {
  const steps = (s: Spin, secs: number) => { for (let i = 0; i < secs * 60; i++) stepSpin(s, 1 / 60); };
  it("flick spins and lands on a face", () => {
    const s: Spin = { angle: 0, vel: 0 };
    flickSpin(s, 3);
    expect(s.vel).toBeGreaterThan(10);
    steps(s, 6);
    expect(offPi(s.angle)).toBeLessThan(0.01);
    expect(Math.abs(s.vel)).toBeLessThan(0.01);
  });
  it("flip turns over", () => {
    const s: Spin = { angle: 0, vel: 0 };
    flipSpin(s);
    steps(s, 2);
    expect(face(s)).toBe(1);
    flipSpin(s);
    steps(s, 2);
    expect(face(s)).toBe(0);
  });
});
