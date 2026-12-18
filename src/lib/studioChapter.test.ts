import { describe, expect, it } from "vitest";
import { CHAPTERS } from "../worlds/studio/timeline";
import { STUDIO_CHAPTER_IDS, studioChapterAt } from "./studioChapter";

describe("studioChapterAt (the nav's chapter in the studio)", () => {
  it("names the studio's chapters in the timeline's order", () => {
    expect(STUDIO_CHAPTER_IDS).toEqual(CHAPTERS.map((c) => c.id));
  });
  // tops of top, about, stack, projects, experience, contact
  const tops = [0, 900, 4000, 7000, 9000, 12000];
  it("is the last chapter whose section has reached mid-screen", () => {
    expect(studioChapterAt(tops, 0, 900)).toBe(0);
    expect(studioChapterAt(tops, 449, 900)).toBe(0);
    expect(studioChapterAt(tops, 450, 900)).toBe(1);
    expect(studioChapterAt(tops, 3000, 900)).toBe(1); // Services folds into About
    expect(studioChapterAt(tops, 3600, 900)).toBe(2);
    expect(studioChapterAt(tops, 20000, 900)).toBe(5);
  });
  it("skips a section that is missing", () => {
    expect(studioChapterAt([0, null, 4000, 7000, 9000, 12000], 1000, 900)).toBe(0);
  });
});
