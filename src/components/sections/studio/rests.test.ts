import { describe, expect, it } from "vitest";
import { restOpacity, restsFor, sectionLocal } from "./rests";

describe("restsFor", () => {
  it("alternates sides starting right, evenly inside the chapter", () => {
    const r = restsFor(3);
    expect(r.map((x) => x.side)).toEqual(["right", "left", "right"]);
    for (const x of r) expect(x.at > 0.08 && x.at < 0.92).toBe(true);
    expect(r[1].at - r[0].at).toBeCloseTo(r[2].at - r[1].at, 9);
  });
});

describe("restOpacity", () => {
  it("is fully up at its point and held close by", () => {
    expect(restOpacity(0.5, 0.5)).toBe(1);
    expect(restOpacity(0.54, 0.5)).toBe(1);
    expect(restOpacity(0.46, 0.5)).toBe(1);
  });
  it("is gone 0.11 either side", () => {
    expect(restOpacity(0.61, 0.5)).toBe(0);
    expect(restOpacity(0.39, 0.5)).toBe(0);
  });
  it("fades between", () => {
    const v = restOpacity(0.57, 0.5);
    expect(v).toBeGreaterThan(0);
    expect(v).toBeLessThan(1);
  });
});

describe("sectionLocal", () => {
  it("runs 0..1 across a tall section's pinned scroll", () => {
    // section 4000 px tall, view 1000: pinned for 3000 px of scroll
    expect(sectionLocal(0, 4000, 1000)).toBe(0);
    expect(sectionLocal(-1500, 4000, 1000)).toBe(0.5);
    expect(sectionLocal(-3000, 4000, 1000)).toBe(1);
    expect(sectionLocal(500, 4000, 1000)).toBe(0);
    expect(sectionLocal(-9000, 4000, 1000)).toBe(1);
  });
});
