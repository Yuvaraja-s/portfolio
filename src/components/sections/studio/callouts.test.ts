import { describe, expect, it } from "vitest";
import { defaultPin, pinAt, type PinTrack } from "./callouts";

const track: PinTrack = { label: "x", frames: [24, 60], at: [[0.2, 0.4], [0.4, 0.6], [0.6, 0.6], [0.8, 0.2]] };

describe("pinAt", () => {
  it("is null before and after its frame range", () => {
    expect(pinAt(track, 23)).toBeNull();
    expect(pinAt(track, 61)).toBeNull();
  });
  it("is the key point on a key frame", () => {
    expect(pinAt(track, 24)).toEqual([0.2, 0.4]);
    expect(pinAt(track, 36)).toEqual([0.4, 0.6]);
  });
  it("is the midpoint halfway between keys", () => {
    const p = pinAt(track, 30)!;
    expect(p[0]).toBeCloseTo(0.3, 9);
    expect(p[1]).toBeCloseTo(0.5, 9);
  });
  it("holds the last key to the end of the range", () => {
    expect(pinAt(track, 60)).toEqual([0.8, 0.2]);
  });
});

describe("defaultPin", () => {
  it("brings the stats in one after another once the summary has gone, each held a while", () => {
    expect([0, 1, 2, 3].map((i) => defaultPin(i, 4, 0.3))).toEqual([null, null, null, null]);
    const firsts = [0, 1, 2, 3].map((i) => {
      for (let t = 0; t <= 1.0001; t += 0.01) if (defaultPin(i, 4, t)) return t;
      return 2;
    });
    for (let i = 1; i < 4; i++) expect(firsts[i]).toBeGreaterThan(firsts[i - 1]);
    expect(firsts[3]).toBeLessThan(1);
    expect(defaultPin(3, 4, 1)).not.toBeNull();
  });
});

describe("defaultPin on phones (solo)", () => {
  it("shows exactly one stat at a time through the stats' stretch", () => {
    for (let t = 0.41; t < 0.99; t += 0.01) {
      const on = [0, 1, 2, 3].filter((i) => defaultPin(i, 4, t, true));
      expect(on.length, `t=${t.toFixed(2)}`).toBeLessThanOrEqual(1);
    }
  });
  it("still gives every stat its turn", () => {
    for (const i of [0, 1, 2, 3]) {
      expect(Array.from({ length: 100 }, (_, k) => k / 100).some((t) => defaultPin(i, 4, t, true))).toBe(true);
    }
  });
});
