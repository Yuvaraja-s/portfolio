import { describe, expect, it } from "vitest";
import { diveQuality } from "./quality";

describe("diveQuality", () => {
  it("phones get fewer particles, lower meshes and no bloom", () => {
    expect(diveQuality(true)).toEqual({
      snow: 400, bio: 300, stars: 2200, shafts: 12, bubbles: 220,
      oceanSeg: 160, surfaceSeg: 96, seabedSeg: 96, bloom: false,
    });
  });

  it("desktop gets the full effects", () => {
    expect(diveQuality(false)).toEqual({
      snow: 1200, bio: 1400, stars: 4500, shafts: 22, bubbles: 520,
      oceanSeg: 256, surfaceSeg: 160, seabedSeg: 192, bloom: true,
    });
  });

  it("every phone budget is at most the desktop one", () => {
    const p = diveQuality(true), d = diveQuality(false);
    for (const k of ["snow", "bio", "stars", "shafts", "bubbles", "oceanSeg", "surfaceSeg", "seabedSeg"] as const) {
      expect(p[k]).toBeLessThanOrEqual(d[k]);
    }
  });
});
