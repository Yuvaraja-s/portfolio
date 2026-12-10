import { describe, expect, it } from "vitest";
import { frameAt } from "./focusReveal";

describe("frameAt", () => {
  const a = { x: 0, y: 0, w: 10, h: 10 };
  const b = { x: 100, y: 0, w: 20, h: 10 };

  it("starts on the first word and ends on the second", () => {
    expect(frameAt(0, a, b)).toEqual(a);
    expect(frameAt(1, a, b)).toEqual(b);
  });

  it("stretches over both words halfway, in either direction", () => {
    expect(frameAt(0.5, a, b)).toEqual({ x: 0, y: 0, w: 120, h: 10 });
    expect(frameAt(0.5, b, a)).toEqual({ x: 0, y: 0, w: 120, h: 10 });
  });

  it("grows ahead before the trailing edge leaves", () => {
    expect(frameAt(0.25, a, b).w).toBeGreaterThan(10);
    expect(frameAt(0.25, a, b).x).toBe(0);
  });
});
