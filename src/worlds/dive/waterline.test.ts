import { describe, expect, it } from "vitest";
import { WATER_Y } from "./seaTheme";
import { WATERLINE_BAND, meniscusRow, underAmount, waterlineMix } from "./waterline";

describe("waterlineMix", () => {
  it("is off well above and well below the surface", () => {
    expect(waterlineMix(WATER_Y + 5, WATER_Y)).toBe(0);
    expect(waterlineMix(WATER_Y - 5, WATER_Y)).toBe(0);
    expect(waterlineMix(WATER_Y + WATERLINE_BAND, WATER_Y)).toBe(0);
    expect(waterlineMix(WATER_Y - WATERLINE_BAND, WATER_Y)).toBe(0);
  });
  it("is full at the surface and partial in between", () => {
    expect(waterlineMix(WATER_Y, WATER_Y)).toBe(1);
    expect(waterlineMix(WATER_Y + 0.3, WATER_Y)).toBeGreaterThan(0);
    expect(waterlineMix(WATER_Y + 0.3, WATER_Y)).toBeLessThan(1);
    expect(waterlineMix(WATER_Y - 0.3, WATER_Y)).toBeCloseTo(waterlineMix(WATER_Y + 0.3, WATER_Y));
  });
});

describe("meniscusRow", () => {
  // Level camera: forward has no vertical part, up is straight up.
  const level = { forwardY: 0, upY: 1, tanHalfFov: Math.tan((55 / 2) * (Math.PI / 180)) };
  it("sits mid-screen when the camera is at the surface", () => {
    expect(meniscusRow(WATER_Y, WATER_Y, level)).toBeCloseTo(0.5);
  });
  it("sweeps from the bottom edge to the top edge across the band", () => {
    expect(meniscusRow(WATER_Y + WATERLINE_BAND, WATER_Y, level)).toBeCloseTo(0);
    expect(meniscusRow(WATER_Y - WATERLINE_BAND, WATER_Y, level)).toBeCloseTo(1);
  });
  it("drops when the camera looks up", () => {
    expect(meniscusRow(WATER_Y, WATER_Y, { ...level, forwardY: 0.1 })).toBeLessThan(0.5);
  });
});

describe("underAmount", () => {
  it("keeps the scene above water down to the surface, where the split does the work", () => {
    expect(underAmount(WATER_Y + 3, WATER_Y)).toBe(0);
    expect(underAmount(WATER_Y, WATER_Y)).toBe(0);
  });
  it("is fully under once the camera is past the split", () => {
    expect(underAmount(WATER_Y - WATERLINE_BAND - 0.1, WATER_Y)).toBe(1);
    expect(underAmount(WATER_Y - 40, WATER_Y)).toBe(1);
  });
  it("rises while the split fades out", () => {
    const a = underAmount(WATER_Y - 0.4, WATER_Y);
    const b = underAmount(WATER_Y - 0.55, WATER_Y);
    expect(a).toBeGreaterThan(0);
    expect(b).toBeGreaterThan(a);
    expect(b).toBeLessThan(1);
  });
});
