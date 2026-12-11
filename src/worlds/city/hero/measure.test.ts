import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { measureModel } from "./measure";

/** A skinned box 1 m tall whose armature (listed after the mesh, as many exporters do) is scaled 2×. */
function meshFirstModel() {
  const geo = new THREE.BoxGeometry(0.4, 1, 0.4).translate(0, 0.5, 0);
  const n = geo.attributes.position.count;
  geo.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(new Array(n * 4).fill(0), 4));
  geo.setAttribute("skinWeight", new THREE.Float32BufferAttribute(Array.from({ length: n * 4 }, (_, i) => (i % 4 === 0 ? 1 : 0)), 4));
  const bone = new THREE.Bone();
  const skeleton = new THREE.Skeleton([bone]); // bound at rest (identity)
  const mesh = new THREE.SkinnedMesh(geo, new THREE.MeshBasicMaterial());
  mesh.bind(skeleton, new THREE.Matrix4());
  const armature = new THREE.Group();
  armature.add(bone);
  armature.scale.setScalar(2);
  const root = new THREE.Group();
  root.add(mesh, armature);
  return root;
}

describe("measureModel", () => {
  it("measures a skinned model in its posed size even when the mesh comes before its armature", () => {
    const box = measureModel(meshFirstModel());
    expect(box.max.y - box.min.y).toBeCloseTo(2, 3);
  });
});
