import { describe, expect, it } from "vitest";
import { activeIndex } from "./ring";

describe("activeIndex", () => {
  it("names the card facing the viewer for a ring angle", () => {
    expect(activeIndex(0, 8)).toBe(0);
    expect(activeIndex(-45, 8)).toBe(1);
    expect(activeIndex(45, 8)).toBe(7);
    expect(activeIndex(-360, 8)).toBe(0);
    expect(activeIndex(-50, 8)).toBe(1);
    expect(activeIndex(-700, 8)).toBe(0);
  });
});
