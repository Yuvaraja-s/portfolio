import type * as THREE from "three";

/**
 * What the hero shares with its webs: where its right wrist is (null while
 * there is no hero on screen) and the point the latest web was shot at, for
 * it to look at.
 */
export const heroLink: {
  wrist: ((out: THREE.Vector3) => THREE.Vector3) | null;
  aim: THREE.Vector3 | null;
} = { wrist: null, aim: null };
