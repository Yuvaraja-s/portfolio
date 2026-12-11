import { describe, expect, it } from "vitest";
import { readingAt } from "./reading";

describe("readingAt", () => {
  it("is 0 in the hero", () => {
    expect(readingAt(0)).toBe(0);
    expect(readingAt(0.3)).toBe(0);
  });

  it("is 1 while parked on a content section", () => {
    for (const s of [1, 3, 5, 8]) expect(readingAt(s)).toBe(1);
  });

  it("is 0 mid-flight between two sections", () => {
    for (const s of [1.5, 4.5, 6.5]) expect(readingAt(s)).toBe(0);
  });

  it("changes smoothly, never by more than 0.2 per 0.02 of station", () => {
    for (let s = 0; s < 8; s += 0.02) expect(Math.abs(readingAt(s + 0.02) - readingAt(s))).toBeLessThanOrEqual(0.2);
  });
});
