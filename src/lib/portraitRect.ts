/**
 * Where the home portrait stands, in CSS px of the view: on the bottom edge,
 * centred, in the photo's aspect. Shared by the grain portrait (canvas), the
 * wordmark's cut-out (CSS mask) and the poster photo, so all three line up.
 */
export const PORTRAIT_ASPECT = 0.8056;

export function portraitRect(vw: number, vh: number, aspect = PORTRAIT_ASPECT) {
  const maxW = vw < 768 ? vw * 0.98 : vw * 0.62;
  const height = Math.min(vh * 0.94, maxW / aspect);
  const width = height * aspect;
  return { left: (vw - width) / 2, top: vh - height, width, height };
}
