import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

/**
 * The hero's model, under public/. Replace the files with the licensed model
 * when it arrives: any rig with Mixamo bone names works, with or without its
 * own clips (stand-ins cover the rest). `yaw` turns a model that does not
 * face +z; `height` is metres.
 */
export const HERO_MODEL = { desktop: "avatar.glb", phone: "avatar-mobile.glb", height: 1.8, yaw: 0 } as const;

let loader: GLTFLoader | null = null;
function gltfLoader() {
  if (!loader) {
    loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    // Avatar exporters often use Draco; the decoder is only fetched if a model needs it.
    const draco = new DRACOLoader();
    draco.setDecoderPath("https://www.gstatic.com/draco/versioned/decoders/1.5.7/");
    loader.setDRACOLoader(draco);
  }
  return loader;
}

/** Loads the hero (the phone file first on phones, then the desktop one); null if every file fails. */
export async function loadHero(phone: boolean): Promise<GLTF | null> {
  const files = phone ? [HERO_MODEL.phone, HERO_MODEL.desktop] : [HERO_MODEL.desktop];
  for (const f of files) {
    try {
      return await gltfLoader().loadAsync(import.meta.env.BASE_URL + f);
    } catch {
      /* try the next file */
    }
  }
  return null;
}
