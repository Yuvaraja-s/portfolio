import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { cinematicMaterials } from "./cinematic";

const mesh = (name: string, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => {
  const map = new THREE.Texture();
  const m = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ name, map, roughness: 0.8, ...extra }));
  return { m, map };
};

describe("cinematicMaterials", () => {
  it("gives the suit a fabric sheen and a thin rain-wet coat, keeping its textures", () => {
    const { m, map } = mesh("outfit");
    const root = new THREE.Group().add(m);
    cinematicMaterials(root);
    const mat = m.material as THREE.MeshPhysicalMaterial;
    expect(mat.isMeshPhysicalMaterial).toBe(true);
    expect(mat.map).toBe(map);
    expect(mat.sheen).toBeGreaterThan(0);
    expect(mat.clearcoat).toBeGreaterThan(0);
    expect(mat.clearcoatRoughness).toBeLessThan(0.5);
  });

  it("gives the skin a soft sheen and only a faint wet sheen", () => {
    for (const name of ["AvatarHead", "AvatarBody"]) {
      const { m } = mesh(name);
      cinematicMaterials(new THREE.Group().add(m));
      const mat = m.material as THREE.MeshPhysicalMaterial;
      expect(mat.isMeshPhysicalMaterial, name).toBe(true);
      expect(mat.sheen, name).toBeGreaterThan(0);
      expect(mat.clearcoat, name).toBeGreaterThan(0);
      expect(mat.clearcoat, name).toBeLessThanOrEqual(0.2);
    }
  });

  it("keeps the blended pieces (corneas, hair) blended and leaves unknown materials alone", () => {
    const { m: hair } = mesh("haircut", { transparent: true });
    const { m: other } = mesh("prop");
    const before = other.material;
    cinematicMaterials(new THREE.Group().add(hair, other));
    expect((hair.material as THREE.Material).transparent).toBe(true);
    expect(other.material).toBe(before);
  });

  it("frees the materials it replaces", () => {
    const { m } = mesh("outfit");
    const old = m.material as THREE.Material;
    let freed = false;
    old.addEventListener("dispose", () => (freed = true));
    cinematicMaterials(new THREE.Group().add(m));
    expect(freed).toBe(true);
  });
});
