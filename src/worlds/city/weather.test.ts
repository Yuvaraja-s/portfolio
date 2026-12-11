import { describe, expect, it } from "vitest";
import { lightningAt } from "./weather";

const samples = (storm: number, seed: number, from = 0, to = 60) => {
  const out: number[] = [];
  for (let t = from; t <= to + 1e-9; t += 0.05) out.push(lightningAt(t, storm, seed));
  return out;
};

describe("lightningAt", () => {
  it("never flashes without a storm", () => {
    expect(samples(0, 3).every((v) => v === 0)).toBe(true);
  });

  it("flashes bright at least once in any 30 s of full storm", () => {
    for (const seed of [1, 2, 3, 4]) for (let from = 0; from <= 90; from += 7.5) expect(Math.max(...samples(1, seed, from, from + 30))).toBeGreaterThan(0.8);
  });

  it("keeps every flash under 0.6 s", () => {
    const s = samples(1, 5, 0, 120);
    let run = 0, longest = 0;
    for (const v of s) {
      run = v > 0 ? run + 1 : 0;
      longest = Math.max(longest, run);
    }
    expect(longest * 0.05).toBeLessThanOrEqual(0.6);
  });

  it("is a pure function of its inputs", () => {
    expect(samples(0.7, 9)).toEqual(samples(0.7, 9));
    expect(samples(0.7, 9)).not.toEqual(samples(0.7, 10));
  });

  it("stays within 0–1", () => {
    expect(samples(1, 11, 0, 120).every((v) => v >= 0 && v <= 1)).toBe(true);
  });
});
