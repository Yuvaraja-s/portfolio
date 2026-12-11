import * as THREE from "three";

/**
 * The model's box as posed. Skinned meshes are measured through their bones'
 * world matrices, so the whole tree is updated first: exporters often list
 * the mesh before its armature, whose matrices would otherwise still be at
 * identity when the mesh is measured.
 */
export function measureModel(model: THREE.Object3D): THREE.Box3 {
  model.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(model);
}
