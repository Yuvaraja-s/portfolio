import { describe, expect, it } from "vitest";
import { SPEED, approach, wrapZ } from "./tunnel";

describe("wrapZ", () => {
  it("wraps a depth into (−depth, 0]", () => {
    expect(wrapZ(10, 100)).toBe(-90);
    expect(wrapZ(-150, 100)).toBe(-50);
    expect(wrapZ(0, 100)).toBe(0);
    expect(wrapZ(-100, 100)).toBe(0);
    expect(wrapZ(-99, 100)).toBe(-99);
  });
});

describe("approach", () => {
  it("eases towards the target exponentially at rate 4", () => {
    expect(approach(0, 1, 0.25)).toBeCloseTo(1 - Math.exp(-1));
    expect(approach(2, 2, 1)).toBe(2);
    expect(approach(4, 0, 0.5, 2)).toBeCloseTo(4 * Math.exp(-1));
  });
});

describe("SPEED", () => {
  it("names cruise, stopped and rush in segments per second", () => {
    expect(SPEED).toEqual({ cruise: 1, stopped: 0, rush: 4 });
  });
});
