/**
 * Phones and tablets (iOS Safari above all). They get lighter versions of the
 * heavy parts: a smaller guide model, and in the tour a guide drawn from
 * pre-rendered pictures instead of a second WebGL canvas, which made iPhone
 * Safari kill the page the moment the tour started.
 */
export const LITE_DEVICE =
  typeof window !== "undefined" &&
  (window.innerWidth < 900 ||
    /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) ||
    (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform)));
