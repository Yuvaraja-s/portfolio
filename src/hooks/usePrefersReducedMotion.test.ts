import { describe, expect, it } from "vitest";
import { reducedMotionNow } from "./usePrefersReducedMotion";

describe("reducedMotionNow", () => {
  it("reads the OS setting synchronously, so the first render already honours it", () => {
    const win = { matchMedia: (q: string) => ({ matches: q === "(prefers-reduced-motion: reduce)" }) };
    expect(reducedMotionNow(win)).toBe(true);
    expect(reducedMotionNow({ matchMedia: () => ({ matches: false }) })).toBe(false);
  });

  it("is false where there is no window (server render, tests)", () => {
    expect(reducedMotionNow(undefined)).toBe(false);
  });
});
