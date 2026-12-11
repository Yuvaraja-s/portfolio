import { describe, expect, it } from "vitest";
import { holoLayout } from "./holo";

const SIZES = [1, 2, 5, 8, 12];

describe("holoLayout: the lab's holo panels on an arc facing the centre", () => {
  it("gives n panels, each at the radius from the centre", () => {
    for (const n of SIZES) {
      const ps = holoLayout(n, 4.5);
      expect(ps).toHaveLength(n);
      for (const p of ps) expect(Math.abs(Math.hypot(p.x, p.z) - 4.5)).toBeLessThan(1e-6);
    }
  });

  it("turns each panel (a plane facing +z) to face the centre", () => {
    for (const n of SIZES) {
      for (const p of holoLayout(n, 3)) {
        // A plane's normal (0, 0, 1) turned by yaw about y is (sin yaw, 0, cos yaw).
        expect(Math.sin(p.yaw)).toBeCloseTo(-p.x / 3, 6);
        expect(Math.cos(p.yaw)).toBeCloseTo(-p.z / 3, 6);
      }
    }
  });

  it("spreads them over at most 160°, and over some arc when there are two or more", () => {
    for (const n of SIZES) {
      const angles = holoLayout(n, 5).map((p) => Math.atan2(p.x, -p.z));
      const span = Math.max(...angles) - Math.min(...angles);
      expect(span).toBeLessThanOrEqual((160 * Math.PI) / 180 + 1e-9);
      if (n > 1) expect(span).toBeGreaterThan((60 * Math.PI) / 180);
    }
  });

  it("is symmetric about 0: the i-th and the i-th from the end mirror each other", () => {
    for (const n of SIZES) {
      const ps = holoLayout(n, 5);
      ps.forEach((p, i) => {
        const m = ps[n - 1 - i];
        expect(p.x).toBeCloseTo(-m.x, 6);
        expect(p.z).toBeCloseTo(m.z, 6);
        expect(p.yaw).toBeCloseTo(-m.yaw, 6);
      });
    }
  });

  it("gives nothing for no panels", () => {
    expect(holoLayout(0, 5)).toEqual([]);
  });
});
