import { useEffect, useMemo, useRef } from "react";
import { useFrame, useLoader } from "@react-three/fiber";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import type { Gesture } from "../../lib/tour";
import type { AvatarMode } from "./AvatarStage";

type Props = { url: string; mode: AvatarMode; gesture: Gesture; speaking: boolean };

/** Clip names to look for, in order, for each situation (matched case-insensitively). */
const CLIPS: Record<string, string[]> = {
  travel: ["fly", "float", "walk", "run"],
  done: ["celebrate", "cheer", "wave"],
  wave: ["wave", "greet", "hello"],
  point: ["point", "show", "talk", "idle"],
  think: ["think", "idle"],
  talk: ["talk", "explain", "idle"],
  celebrate: ["celebrate", "cheer", "wave"],
};

/** Mouth blendshapes used by common avatar exporters (ARKit / Oculus visemes). */
const MOUTH = ["jawOpen", "mouthOpen", "viseme_aa", "viseme_O", "MouthOpen"];

/**
 * Loads your rigged avatar (public/avatar.glb), fits it to the stage and
 * cross-fades between its animation clips as the guide flies, points and
 * talks. If the model has mouth blendshapes they move while it speaks.
 */
export default function GltfAvatar({ url, mode, gesture, speaking }: Props) {
  // Compressed models are common from avatar exporters: support Draco and Meshopt.
  const gltf = useLoader(GLTFLoader, url, (loader) => {
    const draco = new DRACOLoader();
    draco.setDecoderPath("https://www.gstatic.com/draco/versioned/decoders/1.5.7/");
    loader.setDRACOLoader(draco);
    loader.setMeshoptDecoder(MeshoptDecoder);
  });
  const root = useRef<THREE.Group>(null);
  const mixer = useMemo(() => new THREE.AnimationMixer(gltf.scene), [gltf]);
  const current = useRef<THREE.AnimationAction | null>(null);

  // Normalise size: 2 units tall, feet on the ground, centred.
  const fitted = useMemo(() => {
    const box = new THREE.Box3().setFromObject(gltf.scene);
    const size = box.getSize(new THREE.Vector3());
    const scale = 2 / Math.max(size.y, 1e-3);
    const center = box.getCenter(new THREE.Vector3());
    return { scale, offset: new THREE.Vector3(-center.x * scale, -box.min.y * scale, -center.z * scale) };
  }, [gltf]);

  const mouths = useMemo(() => {
    const found: { mesh: THREE.Mesh; index: number }[] = [];
    gltf.scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      const dict = mesh.morphTargetDictionary;
      if (!dict || !mesh.morphTargetInfluences) return;
      const key = MOUTH.find((k) => k in dict);
      if (key) found.push({ mesh, index: dict[key] });
    });
    return found;
  }, [gltf]);

  useEffect(() => {
    const find = (name: string) => gltf.animations.find((a) => a.name.toLowerCase().includes(name));
    const situation = mode === "travel" ? "travel" : mode === "done" ? "done" : gesture;
    const names = CLIPS[situation] ?? ["idle"];
    let clip: THREE.AnimationClip | undefined;
    for (const n of [...names, "idle"]) if ((clip = find(n))) break;
    clip ??= gltf.animations[0];
    if (!clip) return;
    const next = mixer.clipAction(clip);
    if (current.current === next) return;
    next.reset().fadeIn(0.4).play();
    current.current?.fadeOut(0.4);
    current.current = next;
  }, [mode, gesture, gltf, mixer]);

  useFrame((state, delta) => {
    mixer.update(Math.min(delta, 0.05));
    const t = state.clock.elapsedTime;
    if (root.current) {
      // Turn toward the direction of travel, or toward what it's pointing at.
      const target = mode === "travel" ? 1.05 : gesture === "point" ? 0.6 : 0.3;
      root.current.rotation.y += (target - root.current.rotation.y) * (1 - Math.exp(-6 * delta));
      // Hover while flying.
      const lift = mode === "travel" ? 0.25 + Math.sin(t * 3) * 0.05 : 0;
      root.current.position.y += (lift - root.current.position.y) * (1 - Math.exp(-5 * delta));
    }
    const open = speaking ? 0.25 + 0.45 * Math.abs(Math.sin(t * 11) * Math.sin(t * 4.3)) : 0;
    for (const { mesh, index } of mouths) {
      const inf = mesh.morphTargetInfluences!;
      inf[index] += (open - inf[index]) * 0.5;
    }
  });

  return (
    <group ref={root}>
      <primitive object={gltf.scene} scale={fitted.scale} position={fitted.offset} />
    </group>
  );
}
