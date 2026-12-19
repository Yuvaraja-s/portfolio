import { describe, expect, it } from "vitest";
import { isWorldCanvas, phoneFilm, studioMode } from "./mode";
import { frameIndex, frameUrl } from "./films";
import { wipeMask, fadeMask } from "./transition";

describe("studioMode", () => {
  const live = { phone: false, reduced: false, gl: true, saveData: false };
  it("is live on a capable desktop", () => {
    expect(studioMode(live)).toBe("live");
  });
  it("is live on a capable phone too (the films play there, from fewer frames: phoneFilm)", () => {
    expect(studioMode({ ...live, phone: true })).toBe("live");
  });
  it("falls back to stills with reduced motion, no or lost WebGL, or Save-Data", () => {
    expect(studioMode({ ...live, reduced: true })).toBe("still");
    expect(studioMode({ ...live, gl: false })).toBe("still");
    expect(studioMode({ ...live, saveData: true })).toBe("still");
  });
});

describe("phoneFilm (phones: the film plays from every 2nd frame, sharp)", () => {
  const walk = { name: "walk", frames: 240, aspect: 16 / 9, widths: [1280, 720] };
  it("keeps half the frames and remembers the step", () => {
    expect(phoneFilm(walk)).toMatchObject({ name: "walk", frames: 120, step: 2, widths: [1280, 720] });
  });
  it("fetches the source frame each phone frame stands for", () => {
    const f = phoneFilm(walk);
    expect(frameUrl("/portfolio/", f, 5, 1280)).toBe("/portfolio/studio/walk/1280/0010.webp");
    expect(frameUrl("/portfolio/", f, frameIndex(f, 1), 1280)).toBe("/portfolio/studio/walk/1280/0238.webp");
  });
  it("never asks past the last source frame", () => {
    const odd = phoneFilm({ ...walk, frames: 121 });
    expect(odd.frames).toBe(61);
    expect(frameUrl("/", odd, odd.frames - 1, 720)).toBe("/studio/walk/720/0120.webp");
  });
});

describe("phoneFilm with a portrait cut (phone: the 9:16 middle at full height)", () => {
  const passage = { name: "passage", frames: 360, aspect: 16 / 9, widths: [1920, 1280, 720], phone: { width: 810, aspect: 0.5625 } };
  it("plays the portrait cut: its own shape, always its own width", () => {
    const f = phoneFilm(passage);
    expect(f).toMatchObject({ aspect: 0.5625, fixed: 810, frames: 180, step: 2 });
    expect(frameUrl("/portfolio/", f, 3, 1280)).toBe("/portfolio/studio/passage/810/0006.webp");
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
