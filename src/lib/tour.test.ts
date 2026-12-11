import { describe, expect, it } from "vitest";
import { chapters, stops } from "./tour";
import { SECTION_IDS } from "./world";
import { chapterOfSection } from "../worlds/city/chapters";

describe("guided tour", () => {
  it("visits the sections in page order", () => {
    const order = chapters.map((c) => SECTION_IDS.indexOf(c.id));
    expect(order.every((v, i) => v >= 0 && (i === 0 || v > order[i - 1]))).toBe(true);
  });

  it("labels each stop group with the city chapter it sits in", () => {
    for (const c of chapters) expect(c.chapter).toBe(`Chapter 0${chapterOfSection(c.id).n}`);
  });

  it("keeps no wording from the old underwater site", () => {
    const words = stops.map((s) => `${s.title} ${s.text} ${s.say ?? ""}`).join(" ");
    expect(words).not.toMatch(/\bdiv(e|es|ing)\b|seabed|ocean|underwater|reef/i);
  });
});
