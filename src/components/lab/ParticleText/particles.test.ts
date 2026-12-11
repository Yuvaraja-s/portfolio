import { describe, expect, it } from "vitest";
import { dotBudget, homeDots, makeDots, stepDots } from "./particles";

const off = { x: 0, y: 0, r: 40, active: false };

describe("stepDots", () => {
  it("leaves a dot at home alone when the pointer is away", () => {
    const d = makeDots([{ x: 10, y: 20 }]);
    for (let i = 0; i < 60; i++) stepDots(d, off, 1 / 60);
    expect(d.x[0]).toBe(10);
    expect(d.y[0]).toBe(20);
  });

  it("pushes a dot away from the pointer", () => {
    const d = makeDots([{ x: 100, y: 100 }]);
    const pointer = { x: 95, y: 100, r: 40, active: true };
    stepDots(d, pointer, 1 / 60);
    expect(Math.hypot(d.x[0] - 95, d.y[0] - 100)).toBeGreaterThan(5);
  });

  it("springs a displaced dot home with a wobble", () => {
    const d = makeDots([{ x: 0, y: 0 }]);
    d.x[0] = 30;
    let crossed = false;
    for (let i = 0; i < 180; i++) {
      const before = d.x[0] - d.hx[0];
      stepDots(d, off, 1 / 60);
      if (Math.sign(d.x[0] - d.hx[0]) !== Math.sign(before) && before !== 0) crossed = true;
    }
    expect(Math.hypot(d.x[0], d.y[0])).toBeLessThan(0.5);
    expect(crossed).toBe(true);
  });
});

describe("dotBudget", () => {
  it("gives phones fewer dots", () => {
    expect(dotBudget(true)).toBeLessThan(dotBudget(false));
  });
});

describe("homeDots", () => {
  it("puts every dot back on its home, at rest (reduced motion mid-sweep)", () => {
    const d = makeDots([{ x: 5, y: 7 }, { x: -3, y: 2 }]);
    d.x[0] = 40; d.y[1] = -9; d.vx[0] = 120; d.vy[1] = -80;
    homeDots(d);
    expect(Array.from(d.x)).toEqual(Array.from(d.hx));
    expect(Array.from(d.y)).toEqual(Array.from(d.hy));
    expect(Array.from(d.vx)).toEqual([0, 0]);
    expect(Array.from(d.vy)).toEqual([0, 0]);
  });
});
