import { describe, expect, it } from "vitest";
import { CHAPTERS, sample } from "./timeline";

describe("CHAPTERS", () => {
  it("runs top, about, stack, projects, experience, contact", () => {
    expect(CHAPTERS.map((c) => [c.id, c.film, c.side, c.enter])).toEqual([
      ["top", null, "left", "none"],
      ["about", "walk", "right", "grains"],
      ["stack", "bust-plate", "left", "wipe"],
      ["projects", null, "left", "wipe"],
      ["experience", "passage", "right", "seam"],
      ["contact", "city-close", "left", "seam"],
    ]);
  });
});

describe("sample", () => {
  it("starts a chapter at its span boundary", () => {
    expect(sample(0.5, [1, 1])).toEqual({ chapter: 1, local: 0, transition: 0, kind: "grains" });
  });
  it("runs the transition over the first 12 % of the chapter", () => {
    const a = sample(0.53, [1, 1]);
    expect(a.transition).toBeCloseTo(0.5, 6);
    const b = sample(0.56, [1, 1]);
    expect(b.transition).toBeCloseTo(1, 6);
    expect(b.local).toBeCloseTo(0.12, 6);
  });
  it("clamps progress to the page", () => {
    expect(sample(-1, [1, 1]).chapter).toBe(0);
    expect(sample(2, [1, 1])).toMatchObject({ chapter: 1, local: 1, transition: 1 });
  });
  it("has no hidden state, so back-scrolling reverses exactly", () => {
    const spans = [3, 2, 4, 1, 2, 2];
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 200; i++) {
      const p = rnd();
      const first = sample(p, spans);
      sample(p + 0.1, spans);
      sample(p - 0.1, spans);
      expect(sample(p, spans)).toEqual(first);
    }
  });
});
