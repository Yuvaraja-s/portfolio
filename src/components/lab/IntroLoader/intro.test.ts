import { describe, expect, it } from "vitest";
import { introSchedule } from "./intro";

describe("introSchedule", () => {
  it("brings the words in 0.18 s apart, then the logo, cards, split and end (variant a)", () => {
    const s = introSchedule(["Full", "stack", "developer"], "a");
    expect(s.words).toEqual([0, 0.18, 0.36]);
    expect(s.logo).toBeCloseTo(0.96);
    expect(s.cards).toBeCloseTo(1.46);
    expect(s.split).toBeCloseTo(2.66);
    expect(s.done).toBeCloseTo(3.46);
  });
  it("splits sooner in variant b", () => {
    expect(introSchedule(["x"], "b").done).toBeCloseTo(0 + 0.6 + 0.5 + 0.9 + 0.8);
  });
});
