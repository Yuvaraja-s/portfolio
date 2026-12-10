import { describe, expect, it } from "vitest";
import { holesTorn, tornEdgePath } from "./tear";

describe("holesTorn", () => {
  it("tears one hole per pitch of pull, clamped to the perforation", () => {
    expect(holesTorn(0, 12, 10)).toBe(0);
    expect(holesTorn(35, 12, 10)).toBe(2);
    expect(holesTorn(500, 12, 10)).toBe(10);
    expect(holesTorn(-20, 12, 10)).toBe(0);
  });
});

describe("tornEdgePath", () => {
  it("is a path that changes as holes tear", () => {
    expect(tornEdgePath(0, 10, 12, 120)).not.toBe(tornEdgePath(3, 10, 12, 120));
    expect(tornEdgePath(3, 10, 12, 120).startsWith("M")).toBe(true);
  });
  it("runs from the top of the edge to the bottom", () => {
    const d = tornEdgePath(3, 10, 12, 120);
    expect(d.startsWith("M0 0")).toBe(true);
    expect(d.endsWith("L0 120")).toBe(true);
  });
  it("is straight with nothing torn, and ragged (off the line) only above the tear", () => {
    expect(tornEdgePath(0, 10, 12, 120)).toBe("M0 0 L0 120");
    const pts = [...tornEdgePath(3, 10, 12, 120).matchAll(/[ML]([\d.]+) ([\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])]);
    expect(pts.some(([x, y]) => x > 0 && y < 36)).toBe(true);
    expect(pts.filter(([, y]) => y > 36).every(([x]) => x === 0)).toBe(true);
  });
});
