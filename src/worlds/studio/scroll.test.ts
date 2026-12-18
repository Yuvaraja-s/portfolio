import { describe, expect, it } from "vitest";
import { spansFrom } from "./scroll";
import { sample } from "./timeline";

describe("spansFrom", () => {
  it("starts a chapter when its section's top crosses the middle of the view", () => {
    expect(spansFrom([0, 1000, 2000], 800, 2200)).toEqual([600, 1000, 600]);
  });
  it("gives a missing section no span, so the timeline skips it", () => {
    const spans = spansFrom([0, null, 2000], 800, 2200);
    expect(spans).toEqual([0, 1600, 600]);
    expect(sample(0, spans).chapter).toBe(1);
  });
  it("sums to the scroll range, so page progress maps straight onto the spans", () => {
    const spans = spansFrom([0, 700, 1900, 2600, 4100, 5000], 900, 4800);
    expect(spans.reduce((a, b) => a + b, 0)).toBe(4800);
    expect(spans.every((s) => s >= 0)).toBe(true);
  });
  it("puts a page that cannot scroll in the first chapter", () => {
    const spans = spansFrom([0, 300, 600], 900, 0);
    expect(sample(0, spans).chapter).toBe(0);
  });
});
