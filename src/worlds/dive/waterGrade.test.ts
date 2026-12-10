import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { waterColor } from "./waterGrade";

const light = (c: THREE.Color) => c.getHSL({ h: 0, s: 0, l: 0 }).l;

describe("waterColor", () => {
  it("is shallow blue at the surface and near-black at the seabed", () => {
    expect(waterColor(0, new THREE.Color()).getHexString()).toBe("1b2a38");
    expect(waterColor(1, new THREE.Color()).getHexString()).toBe("020305");
  });
  it("gets darker the deeper you go", () => {
    expect(light(waterColor(0.5, new THREE.Color()))).toBeLessThan(light(waterColor(0.2, new THREE.Color())));
    expect(light(waterColor(0.9, new THREE.Color()))).toBeLessThan(light(waterColor(0.5, new THREE.Color())));
  });
  it("clamps outside 0..1", () => {
    expect(waterColor(-1, new THREE.Color()).getHexString()).toBe("1b2a38");
    expect(waterColor(2, new THREE.Color()).getHexString()).toBe("020305");
  });
});
