/**
 * Live facing of the tour guide, written every frame by TourRig (which
 * knows where the guide stands relative to what it explains) and read by
 * the 3D avatar, which turns its body that way. 1 = faces screen right,
 * -1 = faces screen left. A plain object, so no React re-renders.
 */
export const guide = { facing: 1 as 1 | -1 };
