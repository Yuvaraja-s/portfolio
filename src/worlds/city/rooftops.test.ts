import { describe, expect, it } from "vitest";
import { cityRoofProps, extents, PROP_HEIGHT, rooftopProps } from "./rooftops";
import { CITY, cityCamera, HERO_ROOF, layoutSkyline } from "./skyline";

const towers = layoutSkyline(7, { ...CITY, count: 600 });
const roof = towers[5];

describe("rooftopProps", () => {
  it("is deterministic per seed", () => {
    expect(rooftopProps(roof, 3)).toEqual(rooftopProps(roof, 3));
    const variety = towers.slice(1, 40).some((t) => JSON.stringify(rooftopProps(t, 3)) !== JSON.stringify(rooftopProps(t, 4)));
    expect(variety).toBe(true);
  });

  it("keeps every prop on its roof, 1 m in from the edge", () => {
    const off = towers.slice(0, 120).flatMap((t, i) =>
      rooftopProps(t, i).filter((p) => {
        const [hx, hz] = extents(p);
        return Math.abs(p.x - t.x) + hx > t.w / 2 - 1 || Math.abs(p.z - t.z) + hz > t.d / 2 - 1;
      }),
    );
    expect(off).toEqual([]);
  });

  it("leaves the landing pad (3 m round the roof centre) empty", () => {
    const onPad = towers.slice(0, 120).flatMap((t, i) =>
      rooftopProps(t, i).filter((p) => {
        const [hx, hz] = extents(p);
        const dx = Math.max(0, Math.abs(p.x - t.x) - hx), dz = Math.max(0, Math.abs(p.z - t.z) - hz);
        return Math.hypot(dx, dz) < 3;
      }),
    );
    expect(onPad).toEqual([]);
  });

  it("gives the hero's roof a water tank and an antenna", () => {
    const props = rooftopProps(HERO_ROOF, 1);
    expect(props.filter((p) => p.kind === "tank").length).toBeGreaterThanOrEqual(1);
    expect(props.filter((p) => p.kind === "antenna").length).toBeGreaterThanOrEqual(1);
  });
});

describe("cityRoofProps", () => {
  it("never puts a prop in the camera's way", () => {
    const cam = cityCamera();
    const blocking = cityRoofProps(towers, 40).filter(({ roof: r, prop: p }) => {
      const [hx, hz] = extents(p);
      const top = r.h + PROP_HEIGHT[p.kind];
      return cam.some(([x, y, z]) => Math.abs(x - p.x) < hx + 1.5 && Math.abs(z - p.z) < hz + 1.5 && y < top + 1);
    });
    expect(blocking).toEqual([]);
  });

  it("keeps the hero's tank and antenna after the camera check", () => {
    const hero = cityRoofProps(towers, 40).filter((e) => e.roof === HERO_ROOF).map((e) => e.prop.kind);
    expect(hero).toContain("tank");
    expect(hero).toContain("antenna");
  });
});
