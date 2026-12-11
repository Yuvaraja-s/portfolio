import { useEffect, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { assetUrl } from "./assets";

type Entry = { group: THREE.Group | null; users: number; listeners: Set<() => void> };
const cache = new Map<string, Entry>();
let loader: GLTFLoader | null = null;

/** Frees a loaded model's GPU resources. */
function dispose(group: THREE.Object3D) {
  group.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.geometry.dispose();
    for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
      for (const v of Object.values(mat)) if (v instanceof THREE.Texture) v.dispose();
      mat.dispose();
    }
  });
}

/**
 * A city model (see assets.ts) loaded once per key and device class and
 * shared: read its meshes' geometry and materials (to instance them), or
 * clone it before adding it to the scene. Null until loaded, and null for
 * good if the file is missing or fails to load — it never throws. Freed
 * when the last user unmounts.
 */
export function useCityModel(key: string, phone = false): THREE.Group | null {
  const id = `${key}:${phone ? "phone" : "desktop"}`;
  const [group, setGroup] = useState<THREE.Group | null>(() => cache.get(id)?.group ?? null);
  useEffect(() => {
    let e = cache.get(id);
    if (!e) {
      const entry: Entry = { group: null, users: 0, listeners: new Set() };
      e = entry;
      cache.set(id, entry);
      let url: string | null = null;
      try {
        url = assetUrl(key, phone);
      } catch {
        url = null;
      }
      if (url) {
        if (!loader) {
          loader = new GLTFLoader();
          loader.setMeshoptDecoder(MeshoptDecoder);
        }
        loader.load(
          url,
          (gltf) => {
            if (entry.users === 0 || cache.get(id) !== entry) return dispose(gltf.scene);
            gltf.scene.updateMatrixWorld(true);
            entry.group = gltf.scene;
            entry.listeners.forEach((l) => l());
          },
          undefined,
          () => undefined, // stays null: callers draw without it
        );
      }
    }
    const entry = e;
    entry.users++;
    const update = () => setGroup(entry.group);
    entry.listeners.add(update);
    update();
    return () => {
      entry.listeners.delete(update);
      if (--entry.users === 0) {
        if (entry.group) dispose(entry.group);
        cache.delete(id);
      }
    };
  }, [id, key, phone]);
  return group;
}
