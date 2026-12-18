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

describe("restOpacity (each item holds its whole share, crossfading at the handover)", () => {
  it("always shows something: the opacities sum to 1 at every point of the scroll", () => {
    for (const n of [1, 2, 3, 5])
      for (let t = 0; t <= 1.0001; t += 0.01) {
        const sum = Array.from({ length: n }, (_, i) => restOpacity(t, i, n)).reduce((a, b) => a + b, 0);
        expect(sum).toBeCloseTo(1, 6);
      }
  });
  it("two roles: the first is up from the very start to before the middle, the second from after it to the end", () => {
    expect(restOpacity(0, 0, 2)).toBe(1);
    expect(restOpacity(0.4, 0, 2)).toBe(1);
    expect(restOpacity(0.6, 1, 2)).toBe(1);
    expect(restOpacity(1, 1, 2)).toBe(1);
    expect(restOpacity(0.6, 0, 2)).toBe(0);
  });
  it("crossfades within 0.04 of a handover", () => {
    const v = restOpacity(0.5, 0, 2);
    expect(v).toBeCloseTo(0.5, 6);
    expect(restOpacity(0.455, 0, 2)).toBe(1);
    expect(restOpacity(0.545, 0, 2)).toBe(0);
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
