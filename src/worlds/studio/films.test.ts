import { describe, expect, it } from "vitest";
import { frameIndex, frameUrl, pickWidth, type Film } from "./films";

const film: Film = { name: "walk", frames: 240, aspect: 16 / 9, widths: [720, 1280] };

describe("frameIndex", () => {
  it("maps progress onto the frame range", () => {
    expect([0, 0.5, 1].map((t) => frameIndex(film, t))).toEqual([0, 120, 239]);
  });
  it("clamps outside 0..1", () => {
    expect(frameIndex(film, -0.2)).toBe(0);
    expect(frameIndex(film, 1.3)).toBe(239);
  });
});

describe("frameUrl", () => {
  it("pads the index to four digits under the width folder", () => {
    expect(frameUrl("/portfolio/", film, 7, 720)).toBe("/portfolio/studio/walk/720/0007.webp");
  });
});

describe("pickWidth", () => {
  it("picks the smallest width that covers the screen", () => {
    expect(pickWidth(film, 1440, 1)).toBe(1280);
    expect(pickWidth(film, 390, 3)).toBe(720);
    expect(pickWidth(film, 900, 1)).toBe(1280);
  });
  it("covers the whole view: a tall phone crops a 16:9 film, so it needs the frame its height asks for", () => {
    expect(pickWidth(film, 390, 3, 844)).toBe(1280);
    expect(pickWidth(film, 1440, 1, 900)).toBe(1280);
  });
});
