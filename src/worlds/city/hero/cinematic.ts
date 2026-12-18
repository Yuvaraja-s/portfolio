import * as THREE from "three";

/**
 * Film-look settings per avatar material (by the model's material names):
 * the suit reads as wool in the rain (a fabric sheen, a thin wet coat), the
 * skin soft at grazing angles with only a trace of wet sheen, the hair with
 * a little gloss.
 */
const LOOKS: Record<string, Partial<THREE.MeshPhysicalMaterialParameters>> = {
  outfit: { sheen: 0.6, sheenRoughness: 0.55, sheenColor: new THREE.Color("#3a3d46"), clearcoat: 0.18, clearcoatRoughness: 0.42 },
  AvatarBody: { sheen: 0.35, sheenRoughness: 0.4, sheenColor: new THREE.Color("#c98a78"), clearcoat: 0.12, clearcoatRoughness: 0.4 },
  AvatarHead: { sheen: 0.35, sheenRoughness: 0.4, sheenColor: new THREE.Color("#c98a78"), clearcoat: 0.12, clearcoatRoughness: 0.4 },
  haircut: { sheen: 0.4, sheenRoughness: 0.35, sheenColor: new THREE.Color("#4a4038"), clearcoat: 0.25, clearcoatRoughness: 0.3 },
};

/** The standard-material properties carried over to the physical one. */
const KEEP = [
  "name", "color", "map", "normalMap", "normalScale", "roughness", "roughnessMap", "metalness", "metalnessMap",
  "aoMap", "aoMapIntensity", "emissive", "emissiveMap", "emissiveIntensity", "alphaMap", "transparent", "opacity",
  "alphaTest", "side", "depthWrite", "envMapIntensity", "vertexColors",
] as const;

/** Swaps the avatar's named materials for film-look physical ones (textures kept); frees the ones it replaces. */
export function cinematicMaterials(root: THREE.Object3D): void {
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const swap = (m: THREE.Material) => {
      const look = LOOKS[m.name];
      if (!look || !(m as THREE.MeshStandardMaterial).isMeshStandardMaterial) return m;
      const src = m as THREE.MeshStandardMaterial;
      const p = new THREE.MeshPhysicalMaterial();
      for (const k of KEEP) (p as unknown as Record<string, unknown>)[k] = (src as unknown as Record<string, unknown>)[k];
      p.setValues(look);
      m.dispose();
      return p;
    };
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(swap) : swap(mesh.material);
  });
}
