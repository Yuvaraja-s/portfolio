import { describe, expect, it } from "vitest";
import { building, ROUTE, segmentAt, timeOfDay } from "./journey";

describe("ROUTE", () => {
  it("runs Coimbatore to Chennai Central through the brief's stations, in order", () => {
    expect(ROUTE.stations.map((s) => [s.name, s.at])).toEqual([
      ["Coimbatore", 0], ["Tiruppur", 0.1], ["Erode", 0.22], ["Salem", 0.38],
      ["Jolarpettai", 0.6], ["Katpadi", 0.74], ["Arakkonam", 0.87], ["Chennai Central", 1],
    ]);
  });
  it("has at least one tunnel and one river, inside the route", () => {
    expect(ROUTE.segments.some((s) => s.kind === "tunnel")).toBe(true);
    expect(ROUTE.segments.some((s) => s.kind === "river")).toBe(true);
    expect(ROUTE.segments.every((s) => s.from > 0 && s.to < 1 && s.from < s.to)).toBe(true);
  });
});

describe("timeOfDay", () => {
  it("runs from 18:30 to 06:00 next morning", () => {
    expect(timeOfDay(0).hour).toBe(18.5);
    expect(timeOfDay(1).hour % 24).toBe(6);
  });
  it("brings the stars out after dusk and away before dawn", () => {
    expect(timeOfDay(0.5).stars).toBe(1);
    expect(timeOfDay(0).stars).toBe(0);
    expect(timeOfDay(1).stars).toBe(0);
    expect(timeOfDay(0.3).sun).toBe(0);
  });
});

describe("segmentAt", () => {
  const seg = [{ from: 0.2, to: 0.25, kind: "tunnel" as const }, { from: 0.5, to: 0.56, kind: "river" as const }];
  it("names the scenery at a point of the route", () => {
    expect(segmentAt(0.22, seg)).toBe("tunnel");
    expect(segmentAt(0.53, seg)).toBe("river");
    expect(segmentAt(0.4, seg)).toBe("open");
  });
  it("puts a tunnel at the halfway point of the real route (lab-check's step 5)", () => {
    expect(segmentAt(0.5, ROUTE.segments)).toBe("tunnel");
  });
});

describe("building", () => {
  it("is the same city every time", () => {
    expect(building(7, 1)).toEqual(building(7, 1));
  });
  it("keeps every tower between a third and the full band, filling most of its slot", () => {
    for (let layer = 0; layer < 3; layer++)
      for (let i = -50; i < 50; i++) {
        const b = building(i, layer);
        expect(b.h).toBeGreaterThanOrEqual(1 / 3);
        expect(b.h).toBeLessThanOrEqual(1);
        expect(b.fill).toBeGreaterThanOrEqual(0.6);
        expect(b.fill).toBeLessThan(1);
        expect(b.lit).toBeGreaterThanOrEqual(0);
        expect(b.lit).toBeLessThanOrEqual(1);
      }
  });
  it("varies along the street and between layers", () => {
    const hs = Array.from({ length: 20 }, (_, i) => building(i, 2).h);
    expect(new Set(hs.map((h) => h.toFixed(3))).size).toBeGreaterThan(10);
    expect(building(3, 0).h).not.toBe(building(3, 2).h);
  });
});
