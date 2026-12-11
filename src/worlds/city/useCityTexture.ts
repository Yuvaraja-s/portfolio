import { useEffect } from "react";
import * as THREE from "three";
import { assetUrl } from "./assets";

/**
 * A tiling city texture (see assets.ts) for this device class: loaded,
 * set to repeat, passed to `setup` (repeat, colour space) and then to
 * `onLoad` (put it on a material). Never loads if `enabled` is false; a
 * failed load leaves the material as it was. Freed on unmount.
 */
export function useCityTexture(key: string, phone: boolean, setup: (t: THREE.Texture) => void, onLoad: (t: THREE.Texture) => void, enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    let tex: THREE.Texture | null = null;
    new THREE.TextureLoader().load(assetUrl(key, phone), (t) => {
      if (!alive) return t.dispose();
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      setup(t);
      tex = t;
      onLoad(t);
    });
    return () => {
      alive = false;
      tex?.dispose();
    };
    // Loaded once per material set.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, phone, enabled]);
}
