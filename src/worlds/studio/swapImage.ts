import type * as THREE from "three";

/**
 * Puts the next film frame on the plane's texture. WebGL 2 gives a texture
 * fixed-size storage on its first upload, so a frame of another size (a new
 * film, or a phone cut beside a full one) would fail to upload and leave the
 * old film on screen: free the GPU copy first, and three.js allocates afresh.
 */
export function swapImage(tex: THREE.Texture, bitmap: ImageBitmap): void {
  const prev = tex.image as { width: number; height: number } | null;
  if (prev && (prev.width !== bitmap.width || prev.height !== bitmap.height)) tex.dispose();
  tex.image = bitmap;
  tex.needsUpdate = true;
}
