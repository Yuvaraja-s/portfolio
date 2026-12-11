import { describe, expect, it } from "vitest";
import { laneT } from "./traffic";

describe("laneT", () => {
  it("stays in [0, length) for any time, speed and offset", () => {
    for (const speed of [-30, -3.5, 0, 2, 17, 40])
      for (const offset of [-500, -1, 0, 3.3, 900])
        for (let t = -100; t <= 600; t += 0.37) {
          const v = laneT(t, speed, 120, offset);
          expect(v).toBeGreaterThanOrEqual(0);
          expect(v).toBeLessThan(120);
        }
  });

  it("moves continuously except where it wraps", () => {
    const L = 120, dt = 0.01, speed = 18;
    let wraps = 0;
    for (let i = 0; i < 6000; i++) {
      const t = i * dt;
      const d = laneT(t + dt, speed, L, 5) - laneT(t, speed, L, 5);
      if (d < -L / 2) wraps++;
      expect(d < -L / 2 ? d + L : d).toBeCloseTo(speed * dt, 6);
    }
    expect(wraps).toBe(9); // 5 → 1085 m crosses 120, 240, … 1080
  });

  it("runs the other way at negative speeds", () => {
    const L = 200;
    let wraps = 0;
    for (let i = 0; i < 1000; i++) {
      const d = laneT(i * 0.05 + 0.05, -12, L, 50) - laneT(i * 0.05, -12, L, 50);
      if (d > L / 2) wraps++;
      expect(d > L / 2 ? d - L : d).toBeCloseTo(-0.6, 6);
    }
    expect(wraps).toBe(3); // 50 → −550 m crosses 0, −200, −400
  });
});

describe("helicopter loops", () => {
  it("fly at least 20 m above every tower under their path", async () => {
    const { layoutSkyline, CITY, CITY_SEED } = await import("./skyline");
    const { HELI_LOOPS, flightLevel } = await import("./traffic");
    const towers = layoutSkyline(CITY_SEED, { ...CITY, count: 900 });
    expect(HELI_LOOPS.length).toBe(2);
    for (const loop of HELI_LOOPS) {
      const y = flightLevel(towers, loop);
      let under = 0;
      for (const t of towers) {
        const gap = Math.abs(Math.hypot(t.x - loop.cx, t.z - loop.cz) - loop.r);
        if (gap < Math.hypot(t.w, t.d) / 2 + 15) {
          under++;
          expect(y - t.h).toBeGreaterThanOrEqual(20);
        }
      }
      expect(under).toBeGreaterThan(0);
    }
  });
});
