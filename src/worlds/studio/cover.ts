/**
 * Cover-crop a film frame into the view (like CSS object-fit: cover), keeping
 * the frame's focus point in shot, and map frame points to screen pixels so
 * pinned callouts stay on what they point at at any aspect.
 *
 * Both frame and screen coordinates run 0..1 from the top-left corner.
 */

export type Cover = { scale: [number, number]; offset: [number, number] };

/** UV transform for the frame texture: uv' = uv * scale + offset. */
export function coverUV(viewW: number, viewH: number, aspect: number, focusX = 0.5, focusY = 0.5): Cover {
  const view = viewW / viewH;
  const sx = view < aspect ? view / aspect : 1;
  const sy = view > aspect ? aspect / view : 1;
  return { scale: [sx, sy], offset: [(1 - sx) * focusX, (1 - sy) * focusY] };
}

/** A frame-normalised point → its position on screen in CSS px (may fall off-screen). */
export function pinToScreen(
  pt: [number, number],
  viewW: number,
  viewH: number,
  aspect: number,
  focusX = 0.5,
  focusY = 0.5,
): [number, number] {
  const { scale, offset } = coverUV(viewW, viewH, aspect, focusX, focusY);
  return [((pt[0] - offset[0]) / scale[0]) * viewW, ((pt[1] - offset[1]) / scale[1]) * viewH];
}
