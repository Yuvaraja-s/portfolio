import { describe, expect, it } from "vitest";
import { bringTo, dragRing, frontIndex, releaseRing, ringKey, stepRing, type Ring } from "./ring";

const TAU = Math.PI * 2;
const N = 11, W = 1000;
const fresh = (): Ring => ({ angle: 0, vel: 0, target: null, dragging: false });
const run = (r: Ring, secs: number) => { for (let i = 0; i < secs * 60; i++) stepRing(r, N, 1 / 60); };
const whole = (r: Ring) => Math.abs((r.angle * N) / TAU - Math.round((r.angle * N) / TAU));

describe("orbit ring", () => {
  it("frontIndex wraps into range", () => {
    expect(frontIndex(-0.1, N)).toBe(0);
    expect(frontIndex((TAU * 10) / N + 0.01, N)).toBe(10);
    expect(frontIndex(-TAU / N, N)).toBe(10);
  });
  it("throw settles on a card", () => {
    const r = fresh();
    r.dragging = true;
    dragRing(r, 80, W);
    releaseRing(r, 2, W);
    expect(Math.abs(r.vel)).toBeGreaterThan(1);
    run(r, 5);
    expect(whole(r)).toBeLessThan(0.001);
    expect(r.target).toBeNull();
  });
  it("bringTo takes the short way", () => {
    const r = fresh();
    bringTo(r, 10, N);
    const want = r.angle - TAU / N;
    expect(Math.abs(((r.target! - want) % TAU + TAU) % TAU)).toBeLessThan(1e-9);
  });
  it("cancel settles", () => {
    const r = fresh();
    r.dragging = true;
    dragRing(r, 40, W);
    releaseRing(r, 0, W);
    run(r, 3);
    expect(whole(r)).toBeLessThan(0.001);
  });
  it("ring keys", () => {
    const r = fresh();
    expect(ringKey(r, "ArrowRight", N)).toBeNull();
    run(r, 3);
    expect(frontIndex(r.angle, N)).toBe(1);
    expect(ringKey(r, "Enter", N)).toBe("open");
  });
});
