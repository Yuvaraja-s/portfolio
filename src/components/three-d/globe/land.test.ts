import { describe, expect, it } from "vitest";
import { COIMBATORE, decaySpin, decodeMask, facingRotation, landPoints, latLonToVec3 } from "./land";
import { Euler, Vector3 } from "three";

function seeded(seed = 7) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

describe("globe land maths", () => {
  it("decodeMask reads a single set cell", () => {
    const w = 360, h = 180;
    const bytes = new Uint8Array((w * h) / 8);
    const row = 90 - 1 - 5, col = 180 + 5; // lat 5..6, lon 5..6
    const i = row * w + col;
    bytes[i >> 3] |= 0x80 >> (i & 7);
    const isLand = decodeMask(bytes, w, h);
    expect(isLand(5.5, 5.5)).toBe(true);
    expect(isLand(6.5, 5.5)).toBe(false);
    expect(isLand(5.5, 4.5)).toBe(false);
  });
  it("latLonToVec3 puts 0,0 at +z and the pole at +y", () => {
    const a = latLonToVec3(0, 0, 1), b = latLonToVec3(90, 0, 1);
    [0, 0, 1].forEach((v, k) => expect(a[k]).toBeCloseTo(v, 6));
    [0, 1, 0].forEach((v, k) => expect(b[k]).toBeCloseTo(v, 6));
  });
  it("facing turns Coimbatore to the front", () => {
    const r = facingRotation(COIMBATORE.lat, COIMBATORE.lon);
    const v = new Vector3(...latLonToVec3(COIMBATORE.lat, COIMBATORE.lon, 1)).applyEuler(new Euler(r.x, r.y, 0, "XYZ"));
    expect(v.z).toBeGreaterThan(0.999);
  });
  it("landPoints returns count points on the sphere", () => {
    const pts = landPoints(() => true, 500, seeded());
    expect(pts).toHaveLength(500);
    for (const [lat, lon] of pts) {
      expect(Math.abs(lat)).toBeLessThanOrEqual(90);
      expect(Math.abs(lon)).toBeLessThanOrEqual(180);
    }
  });
  it("decaySpin slows by e^-2.5 a second", () => expect(decaySpin(1, 1)).toBeCloseTo(0.082, 3));
});
