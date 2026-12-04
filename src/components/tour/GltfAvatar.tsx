import { useEffect, useMemo, useRef } from "react";
import { useFrame, useLoader } from "@react-three/fiber";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { Gesture } from "../../lib/tour";
import type { AvatarMode } from "./ProceduralAvatar";

type Props = { url: string; mode: AvatarMode; gesture: Gesture };

/**
 * Loads a rigged .glb avatar (e.g. a photo-to-3D model rigged in Mixamo)
 * and cross-fades between its clips. Clip names are matched loosely:
 * anything containing "walk", "wave" or "idle" (case-insensitive).
 */
export default function GltfAvatar({ url, mode, gesture }: Props) {
  const gltf = useLoader(GLTFLoader, url);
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

  useEffect(() => {
    const find = (name: string) => gltf.animations.find((a) => a.name.toLowerCase().includes(name));
    const wanted = mode === "travel" ? "walk" : gesture === "wave" || gesture === "celebrate" || mode === "done" ? "wave" : "idle";
    const clip = find(wanted) ?? find("idle") ?? gltf.animations[0];
    if (!clip) return;
    const next = mixer.clipAction(clip);
    if (current.current === next) return;
    next.reset().fadeIn(0.4).play();
    current.current?.fadeOut(0.4);
    current.current = next;
  }, [mode, gesture, gltf, mixer]);

  useFrame((_, delta) => {
    mixer.update(Math.min(delta, 0.05));
    if (root.current) {
      const target = mode === "travel" ? 1.05 : 0.35;
      root.current.rotation.y += (target - root.current.rotation.y) * (1 - Math.exp(-6 * delta));
    }
  });

  return (
    <group ref={root}>
      <primitive object={gltf.scene} scale={fitted.scale} position={fitted.offset} />
    </group>
  );
}
