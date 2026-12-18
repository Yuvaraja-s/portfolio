import { describe, expect, it } from "vitest";
import manifest from "./city2.json";
import { hasCity2, mediaFor, mediaMode, shouldLoad } from "./media";

const clear = { phone: false, reduced: false, gl: true, saveData: false, paused: false };

describe("city2 media", () => {
  it("builds the chapter's still paths and source sets under the base", () => {
    const m = mediaFor(3, "/portfolio/");
    expect(m.avif).toBe("/portfolio/city2/ch3-1920.avif");
    expect(m.webp).toBe("/portfolio/city2/ch3-1920.webp");
    expect(m.avifSet).toContain("/portfolio/city2/ch3-828.avif 828w");
    expect(m.webpSet).toContain("/portfolio/city2/ch3-1280.webp 1280w");
    expect(m.focus).toBe(manifest.chapters[2].focus);
  });

  it("gives every chapter its moving loop", () => {
    for (const c of manifest.chapters) {
      expect(c.video, `chapter ${c.n}`).toBe(true);
      const m = mediaFor(c.n, "/portfolio/");
      expect(m.mp4).toBe(`/portfolio/city2/ch${c.n}.mp4`);
      expect(m.webm).toBe(`/portfolio/city2/ch${c.n}.webm`);
    }
  });

  it("plays video only when nothing stands in the way", () => {
    expect(mediaMode(clear)).toBe("video");
    for (const k of ["phone", "reduced", "saveData", "paused"] as const) expect(mediaMode({ ...clear, [k]: true })).toBe("still");
    expect(mediaMode({ ...clear, gl: false })).toBe("still");
  });

  it("loads only the chapter and its neighbours", () => {
    expect(shouldLoad(4, 2)).toBe(false);
    expect(shouldLoad(3, 2)).toBe(true);
    expect(shouldLoad(1, 1)).toBe(true);
  });

  it("draws the cinematic chapter backgrounds", () => {
    expect(hasCity2()).toBe(true);
  });

  it("has six chapters in order, each with a focus inside the frame", () => {
    expect(manifest.chapters.map((c) => c.n)).toEqual([1, 2, 3, 4, 5, 6]);
    for (const c of manifest.chapters) {
      expect(c.focus).toBeGreaterThanOrEqual(0);
      expect(c.focus).toBeLessThanOrEqual(1);
    }
  });
});
