import { describe, expect, it } from "vitest";
import { isWorldCanvas, posterFilm, posterUrl, studioMode } from "./mode";
import { fanOut } from "./frameCache";
import { wipeMask, fadeMask } from "./transition";

describe("studioMode", () => {
  const live = { phone: false, reduced: false, gl: true, saveData: false };
  it("is live on a capable desktop", () => {
    expect(studioMode(live)).toBe("live");
  });
  it("is live on a capable phone too (the films show as posters there: posterUrl)", () => {
    expect(studioMode({ ...live, phone: true })).toBe("live");
  });
  it("falls back to stills with reduced motion, no or lost WebGL, or Save-Data", () => {
    expect(studioMode({ ...live, reduced: true })).toBe("still");
    expect(studioMode({ ...live, gl: false })).toBe("still");
    expect(studioMode({ ...live, saveData: true })).toBe("still");
  });
});

describe("posterUrl (phones: one poster per film, never its frame sequence)", () => {
  it("maps any frame of a film to that film's poster at the same width", () => {
    expect(posterUrl("/portfolio/studio/walk/720/0000.webp")).toBe("/portfolio/studio/walk/poster-720.webp");
    expect(posterUrl("/portfolio/studio/bust-plate/1280/0173.webp")).toBe("/portfolio/studio/bust-plate/poster-1280.webp");
  });
  it("hands the cache a one-frame film, so nothing past the poster is fetched", () => {
    const walk = { name: "walk", frames: 240, aspect: 16 / 9, widths: [1280, 720] };
    const one = posterFilm(walk);
    expect(one).toMatchObject({ name: "walk", frames: 1, widths: [1280, 720] });
    expect(fanOut(one.frames, 0)).toEqual([0]); // the poster, nothing more
  });
  it("leaves any other URL alone", () => {
    expect(posterUrl("/portfolio/studio/portrait.bin")).toBe("/portfolio/studio/portrait.bin");
  });
});

describe("isWorldCanvas", () => {
  const el = (match: string | null) => ({ closest: (sel: string) => (match && sel.split(",").includes(match) ? {} : null) });
  it("counts a lost context on the studio's or the city's canvas", () => {
    expect(isWorldCanvas(el("[data-studio]"))).toBe(true);
    expect(isWorldCanvas(el("[data-city-quality]"))).toBe(true);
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
