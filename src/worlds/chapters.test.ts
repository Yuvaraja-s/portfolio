import { describe, expect, it } from "vitest";
import { chapterReadout, formatDepth } from "./chapters";

describe("formatDepth", () => {
  it("writes the surface as 0 m", () => expect(formatDepth(0)).toBe("0 m"));
  it("uses a real minus sign and thousands separators", () => {
    expect(formatDepth(-1500)).toBe("−1,500 m");
    expect(formatDepth(-5)).toBe("−5 m");
  });
});

describe("chapterReadout", () => {
  it("joins depth, label and note", () => {
    expect(chapterReadout("services")).toBe("−40 m · SHALLOWS · the frontend");
    expect(chapterReadout("contact")).toBe("0 m · SURFACED · 200 OK");
  });
  it("leaves out a missing note", () => expect(chapterReadout("about")).toBe("−5 m · THE BREAK"));
  it("falls back to the dive for worlds without chapters yet", () => {
    expect(chapterReadout("projects", "blueprint")).toBe(chapterReadout("projects"));
  });
});
