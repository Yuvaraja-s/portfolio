import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { profile } from "../../data/resume";
import type { Gesture } from "../../lib/tour";
import AiAvatar from "./AiAvatar";
import GltfAvatar from "./GltfAvatar";

export type AvatarMode = "travel" | "talk" | "done";

type Props = { mode: AvatarMode; gesture: Gesture; speaking: boolean };

/** Small transparent canvas that hosts the 3D tour guide above the page. */
export default function AvatarStage({ mode, gesture, speaking }: Props) {
  const url = profile.avatarModelUrl;

  return (
    <Canvas
      dpr={[1, 2]}
      gl={{ alpha: true, antialias: true }}
      camera={{ position: [0, 1.2, 5.4], fov: 30 }}
      style={{ pointerEvents: "none" }}
      onCreated={({ camera }) => camera.lookAt(0, 1.2, 0)}
    >
      <ambientLight intensity={0.75} />
      <directionalLight position={[1.5, 3.5, 4]} intensity={2.4} color="#fff4e8" />
      <pointLight position={[-2.2, 2, -0.5]} intensity={9} color="#e4123a" />
      <pointLight position={[2.2, 1.4, 1]} intensity={7} color="#4de3ff" />
      {url ? (
        <Suspense fallback={<AiAvatar mode={mode} gesture={gesture} speaking={speaking} />}>
          <GltfAvatar url={url} mode={mode} gesture={gesture} />
        </Suspense>
      ) : (
        <AiAvatar mode={mode} gesture={gesture} speaking={speaking} />
      )}
    </Canvas>
  );
}
