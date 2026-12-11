import { describe, expect, it } from "vitest";
import { anchorAt, scrollFor } from "./anchor";

const portrait = [{ top: 0, height: 800 }, { top: 800, height: 1000 }, { top: 1800, height: 3000 }, { top: 4800, height: 900 }];
// Landscape: the tall vh-sized section shrinks a lot, the rest a little.
const landscape = [{ top: 0, height: 390 }, { top: 390, height: 900 }, { top: 1290, height: 1300 }, { top: 2590, height: 700 }];

describe("scroll anchor across a rotation", () => {
  it("records the section at mid-screen and how far through it", () => {
    expect(anchorAt(2600, 800, portrait)).toEqual({ index: 2, frac: (2600 + 400 - 1800) / 3000 });
  });

  it("puts the same point of the same section at mid-screen after the layout changes", () => {
    const a = anchorAt(2600, 800, portrait);
    const y = scrollFor(a, 390, landscape);
    const back = anchorAt(y, 390, landscape);
    expect(back.index).toBe(2);
    expect(back.frac).toBeCloseTo(a.frac, 6);
  });

  it("never asks for a negative scroll", () => {
    expect(scrollFor({ index: 0, frac: 0 }, 900, landscape)).toBe(0);
  });
});
