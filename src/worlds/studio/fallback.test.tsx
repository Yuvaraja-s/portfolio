import { describe, expect, it } from "vitest";
import { isWorldCanvas, phoneGrains, studioMode } from "./mode";
import { wipeMask, fadeMask } from "./transition";

describe("studioMode", () => {
  const live = { phone: false, reduced: false, gl: true, saveData: false };
  it("is live on a capable desktop", () => {
    expect(studioMode(live)).toBe("live");
  });
  it("falls back to posters on a phone, reduced motion, no or lost WebGL, or Save-Data", () => {
    expect(studioMode({ ...live, phone: true })).toBe("still");
    expect(studioMode({ ...live, reduced: true })).toBe("still");
    expect(studioMode({ ...live, gl: false })).toBe("still");
    expect(studioMode({ ...live, saveData: true })).toBe("still");
  });
});

describe("phoneGrains (the grain portrait on a phone, over the posters)", () => {
  const phone = { phone: true, reduced: false, gl: true, saveData: false };
  it("draws the grains on a capable phone", () => {
    expect(phoneGrains(phone)).toBe(true);
  });
  it("not with reduced motion, Save-Data or no/lost WebGL, and not on desktop (the live canvas has them)", () => {
    expect(phoneGrains({ ...phone, reduced: true })).toBe(false);
    expect(phoneGrains({ ...phone, saveData: true })).toBe(false);
    expect(phoneGrains({ ...phone, gl: false })).toBe(false);
    expect(phoneGrains({ ...phone, phone: false })).toBe(false);
  });
});

describe("isWorldCanvas", () => {
  const el = (match: string | null) => ({ closest: (sel: string) => (match && sel.split(",").includes(match) ? {} : null) });
  it("counts a lost context on the studio's or the city's canvas", () => {
    expect(isWorldCanvas(el("[data-studio]"))).toBe(true);
    expect(isWorldCanvas(el("[data-city-quality]"))).toBe(true);
    expect(isWorldCanvas(el("[data-studio-portrait]"))).toBe(true);
  });
  it("ignores other canvases (a lab stage releasing its context)", () => {
    expect(isWorldCanvas(el(null))).toBe(false);
    expect(isWorldCanvas(null)).toBe(false);
  });
});

describe("transition masks", () => {
  const pts: [number, number][] = [];
  for (let i = 0; i <= 10; i++) for (let j = 0; j <= 10; j++) pts.push([i / 10, j / 10]);
  it("wipe shows none of the new frame at 0 and all of it at 1", () => {
    expect(pts.every((p) => wipeMask(p, 0) === 0)).toBe(true);
    expect(pts.every((p) => wipeMask(p, 1) === 1)).toBe(true);
  });
  it("wipe only ever grows with progress, so scrolling back reverses it exactly", () => {
    for (const p of pts) {
      let prev = 0;
      for (let t = 0; t <= 1.0001; t += 0.05) {
        const m = wipeMask(p, t);
        expect(m).toBeGreaterThanOrEqual(prev - 1e-12);
        prev = m;
      }
      expect(wipeMask(p, 0.4)).toBe(wipeMask(p, 0.4));
    }
  });
  it("fade runs 0 to 1", () => {
    expect(fadeMask(0)).toBe(0);
    expect(fadeMask(1)).toBe(1);
    expect(fadeMask(0.5)).toBeGreaterThan(0);
  });
});
