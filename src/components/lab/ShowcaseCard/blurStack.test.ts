import { describe, expect, it } from "vitest";
import { blurStack } from "./blurStack";

describe("blurStack", () => {
  it("doubles the blur up to the maximum", () => {
    expect(blurStack(4, 16).map((b) => b.blur)).toEqual([2, 4, 8, 16]);
  });
  it("starts the first band at the top and lets it overlap the next", () => {
    expect(blurStack(4, 16)[0]).toEqual({ blur: 2, from: 0, to: 0.5 });
  });
  it("clamps the last band to the bottom edge", () => {
    expect(blurStack(4, 16)[3]).toEqual({ blur: 16, from: 0.75, to: 1 });
  });
});
