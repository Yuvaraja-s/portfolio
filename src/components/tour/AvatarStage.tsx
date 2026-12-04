import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { profile } from "../../data/resume";
import type { Gesture } from "../../lib/tour";
import PhotoGuide from "./PhotoGuide";
import GltfAvatar from "./GltfAvatar";

export type AvatarMode = "travel" | "talk" | "done";

type Props = { mode: AvatarMode; gesture: Gesture; speaking: boolean; still?: boolean };

/**
 * Hosts the tour guide above the page: a rigged 3D model when
 * profile.avatarModelUrl is set, otherwise the photo cut-out guide.
 */
export default function AvatarStage({ mode, gesture, speaking, still }: Props) {
  const url = profile.avatarModelUrl;

  if (!url || still) return <PhotoGuide mode={mode} gesture={gesture} speaking={speaking} still={still} />;

  return (
    <Canvas
      dpr={[1, 2]}
      gl={{ alpha: true, antialias: true }}
      camera={{ position: [0, 1.15, 5.4], fov: 30 }}
      style={{ pointerEvents: "none" }}
      onCreated={({ camera }) => camera.lookAt(0, 1.15, 0)}
    >
      <ambientLight intensity={0.7} />
      <directionalLight position={[2, 4, 3]} intensity={2.2} />
      <pointLight position={[-2, 2, -1]} intensity={12} color="#e4123a" />
      <pointLight position={[2, 1, 1.5]} intensity={8} color="#4de3ff" />
      <Suspense fallback={null}>
        <GltfAvatar url={url} mode={mode} gesture={gesture} />
      </Suspense>
    </Canvas>
  );
}
