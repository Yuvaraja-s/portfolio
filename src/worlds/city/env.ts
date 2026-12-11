import { useEffect, useState } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import { assetUrl } from "./assets";

type Entry = { tex: THREE.Texture | null; users: number; listeners: Set<() => void> };
const cache = new Map<string, Entry>();

/**
 * The night HDRI as a prefiltered environment map, loaded once and shared by
 * everything that reflects it; null until it arrives, or if it fails.
 * Disposed when the last user unmounts.
 */
export function useCityEnv(phone: boolean): THREE.Texture | null {
  const gl = useThree((s) => s.gl);
  const id = phone ? "phone" : "desktop";
  const [tex, setTex] = useState<THREE.Texture | null>(() => cache.get(id)?.tex ?? null);
  useEffect(() => {
    let e = cache.get(id);
    if (!e) {
      const entry: Entry = { tex: null, users: 0, listeners: new Set() };
      e = entry;
      cache.set(id, entry);
      new RGBELoader().load(
        assetUrl("night", phone),
        (hdr) => {
          if (entry.users === 0) return hdr.dispose();
          const pmrem = new THREE.PMREMGenerator(gl);
          hdr.mapping = THREE.EquirectangularReflectionMapping;
          entry.tex = pmrem.fromEquirectangular(hdr).texture;
          hdr.dispose();
          pmrem.dispose();
          entry.listeners.forEach((l) => l());
        },
        undefined,
        () => undefined, // no reflections, nothing else changes
      );
    }
    const entry = e;
    entry.users++;
    const update = () => setTex(entry.tex);
    entry.listeners.add(update);
    update();
    return () => {
      entry.listeners.delete(update);
      if (--entry.users === 0) {
        entry.tex?.dispose();
        cache.delete(id);
      }
    };
  }, [gl, id, phone]);
  return tex;
}

/** Lights every standard material in the city faintly with the HDRI (props, models, roofs). */
export function CityEnvironment({ phone, intensity = 0.35 }: { phone: boolean; intensity?: number }) {
  const scene = useThree((s) => s.scene);
  const env = useCityEnv(phone);
  useEffect(() => {
    if (!env) return;
    scene.environment = env;
    scene.environmentIntensity = intensity;
    return () => {
      if (scene.environment === env) scene.environment = null;
    };
  }, [env, scene, intensity]);
  return null;
}
