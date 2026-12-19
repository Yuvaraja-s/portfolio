import { describe, expect, it } from "vitest";
import { fadeFor, strokeSteps, toMaskUV, VISOR } from "./visor";

describe("visor", () => {
  it("halves the liquid every half-life, so an opening closes in about a second", () => {
    expect(fadeFor(VISOR.halfLife / 3) ** 3).toBeCloseTo(0.5, 5);
    // after one second of 60 fps frames, under a tenth of the opening is left
    let m = 1;
    for (let i = 0; i < 60; i++) m *= fadeFor(1 / 60);
    expect(m).toBeLessThan(0.1);
    expect(m).toBeGreaterThan(0.02);
  });

  it("holds a reduced-motion spotlight open longer than the liquid", () => {
    expect(fadeFor(0.1, true)).toBeGreaterThan(fadeFor(0.1));
  });

  it("never fades by more than a long frame's worth after a stall", () => {
    expect(fadeFor(5)).toBe(fadeFor(0.1));
  });

  it("maps the viewport to mask space with y up", () => {
    expect(toMaskUV(0, 0, 800, 600)).toEqual([0, 1]);
    expect(toMaskUV(400, 600, 800, 600)).toEqual([0.5, 0]);
  });

  it("puts enough splats along a fast stroke that the trail has no gaps", () => {
    expect(strokeSteps([0, 0], [0, 0], 0.08)).toBe(1);
    expect(strokeSteps([0, 0], [0.2, 0], 0.08)).toBe(5);
    expect(strokeSteps([0, 0], [5, 5], 0.08)).toBe(16);
  });
});
