import { describe, expect, it } from "vitest";
import { pathThrough, stepReveal } from "./stepPath";

describe("pathThrough", () => {
  it("hops from dot to dot with a lifted arc", () => {
    expect(pathThrough([{ x: 0, y: 0 }, { x: 100, y: 0 }])).toBe("M0 0 Q50 -35 100 0");
    expect(pathThrough([{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 200, y: 0 }])).toBe("M0 0 Q50 -35 100 0 Q150 -35 200 0");
  });

  it("is a single move for one dot", () => {
    expect(pathThrough([{ x: 5, y: 5 }])).toBe("M5 5");
  });
});

describe("stepReveal", () => {
  const stops = [0, 0.33, 0.66, 1];
  it("shows a step once the line reaches it", () => {
    expect(stepReveal(0, stops)).toEqual([1, 0, 0, 0]);
    expect(stepReveal(1, stops)).toEqual([1, 1, 1, 1]);
  });

  it("fades a step in over the ramp before arrival", () => {
    expect(stepReveal(0.3, stops)[1]).toBeCloseTo(0.5);
  });
});
