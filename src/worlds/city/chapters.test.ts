import { describe, expect, it } from "vitest";
import { SECTION_IDS } from "../../lib/world";
import { CITY_CHAPTERS, chapterAt, chapterOfSection } from "./chapters";

describe("city chapters", () => {
  it("are the owner's six, in order", () => {
    expect(CITY_CHAPTERS.map((c) => c.title)).toEqual(["THE AWAKENING", "THE ORIGIN", "SPIDER TECHNOLOGY", "THE MULTIVERSE", "THE FINAL MISSION", "THE FINAL SWING"]);
  });

  it("cover every section once, in page order", () => {
    expect(CITY_CHAPTERS.flatMap((c) => c.sections)).toEqual([...SECTION_IDS]);
  });

  it("find the chapter a section belongs to", () => {
    expect(chapterOfSection("stack").n).toBe(3);
  });

  it("place a station in its chapter, with progress across that chapter's stations", () => {
    expect(chapterAt(0)).toEqual({ index: 0, local: 0 });
    expect(chapterAt(1.5)).toEqual({ index: 1, local: 0.5 }); // about(1) → approach(2)
    expect(chapterAt(8).index).toBe(5);
  });

  it("counts a jump that lands a hair short of a station (sub-pixel scroll) as that station", () => {
    expect(chapterAt(7.99999998)).toEqual({ index: 5, local: 0 });
  });
});
