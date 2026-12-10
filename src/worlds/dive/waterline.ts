import * as THREE from "three";

/** Scene units either side of the surface over which the screen splits. */
export const WATERLINE_BAND = 0.6;

/** How strongly the split shows: 0 outside the band, 1 with the camera at the surface. */
export function waterlineMix(cameraY: number, surfaceY: number): number {
  return 1 - THREE.MathUtils.smoothstep(Math.abs(cameraY - surfaceY), 0, WATERLINE_BAND);
}

/**
 * How far "under water" the scene's grade is (world.under): 0 down to the
 * surface, so the half above the meniscus still shows the night; it rises
 * through the lower half of the band, while the split fades out, and is 1
 * just past it.
 */
export function underAmount(cameraY: number, surfaceY: number): number {
  return THREE.MathUtils.smoothstep(surfaceY - cameraY, WATERLINE_BAND * 0.5, WATERLINE_BAND + 0.1);
}

export type View = {
  /** Vertical part of the camera's forward direction. */
  forwardY: number;
  /** Vertical part of the camera's up direction. */
  upY: number;
  /** tan(vertical fov / 2). */
  tanHalfFov: number;
};

/**
 * Screen row (0 bottom … 1 top) of the meniscus: where the flat surface cuts a
 * virtual lens just in front of the camera. The lens sits at the distance
 * where the row sweeps exactly from the bottom edge to the top edge as a
 * level camera sinks through the band.
 */
export function meniscusRow(cameraY: number, surfaceY: number, view: View): number {
  const lens = WATERLINE_BAND / view.tanHalfFov;
  const ndc = ((surfaceY - cameraY) / lens - view.forwardY) / (view.tanHalfFov * Math.max(1e-3, view.upY));
  return ndc * 0.5 + 0.5;
}
