import { Component, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import type { Group } from "three";
import { guide } from "../../lib/guide";
import { profile } from "../../data/resume";
import type { Gesture } from "../../lib/tour";
import AiAvatar from "./AiAvatar";
import GltfAvatar from "./GltfAvatar";

export type AvatarMode = "travel" | "talk" | "done";

type Props = { mode: AvatarMode; gesture: Gesture; speaking: boolean };

let glbCheck: Promise<boolean> | null = null;

/** Starts the availability check (shared, so it only runs once). */
export function checkAvatarModel(url: string) {
  glbCheck ??= fetch(url, { method: "HEAD" })
    .then((r) => r.ok && !(r.headers.get("content-type") ?? "").includes("text/html"))
    .catch(() => false);
  return glbCheck;
}

/**
 * Whether public/avatar.glb really exists: null while we're still checking.
 * Static hosts and the dev server answer a missing file with an HTML page,
 * so check the type.
 */
function useGlbAvailable(url: string) {
  const [ok, setOk] = useState<boolean | null>(null);
  useEffect(() => {
    let alive = true;
    checkAvatarModel(url).then((v) => alive && setOk(v));
    return () => {
      alive = false;
    };
  }, [url]);
  return ok;
}

/** Falls back to the procedural guide if the model fails to load or parse. */
class ModelBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.warn("avatar.glb could not be loaded; using the built-in guide.", error);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/** Faces the built-in guide the way TourRig says (the real model turns itself). */
function Facing({ children }: { children: ReactNode }) {
  const g = useRef<Group>(null);
  useFrame(() => {
    if (g.current) g.current.scale.x = guide.facing;
  });
  return <group ref={g}>{children}</group>;
}

const PHONE = typeof window !== "undefined" && window.innerWidth < 640;

/** Small transparent canvas that hosts the 3D tour guide. */
export default function AvatarStage({ mode, gesture, speaking }: Props) {
  const hasModel = useGlbAvailable(profile.avatarModelUrl);
  const builtIn = (
    <Facing>
      <AiAvatar mode={mode} gesture={gesture} speaking={speaking} />
    </Facing>
  );

  return (
    <Canvas
      // Phones: a lighter second WebGL context, so it does not starve the 3D world.
      dpr={[1, PHONE ? 1.5 : 2]}
      gl={{ alpha: true, antialias: !PHONE, powerPreference: PHONE ? "low-power" : "default" }}
      camera={{ position: [0, 1.2, 5.4], fov: 30 }}
      style={{ pointerEvents: "none" }}
      onCreated={({ camera }) => camera.lookAt(0, 1.2, 0)}
    >
      <ambientLight intensity={0.75} />
      {/* Sky fill + a cool rim so dark outfits still read against the night background. */}
      <hemisphereLight args={["#f9f4ec", "#1f1d1d", 1.1]} />
      <directionalLight position={[-2.5, 2.5, -3]} intensity={2.2} color="#f3e6c8" />
      {/* Strong rim from behind: outlines the silhouette against the dark page. */}
      <directionalLight position={[0.5, 2.2, -4]} intensity={4} color="#f4ebda" />
      <directionalLight position={[1.5, 3.5, 4]} intensity={2.4} color="#fff4e8" />
      <pointLight position={[-2.2, 2, -0.5]} intensity={9} color="#e63027" />
      <pointLight position={[2.2, 1.4, 1]} intensity={7} color="#ffc700" />
      {/* Show nothing until we know which guide to use, and nothing while the
          real model streams in: otherwise the built-in guide flashes first. */}
      {hasModel === null ? null : hasModel ? (
        <ModelBoundary fallback={builtIn}>
          <Suspense fallback={null}>
            <GltfAvatar url={profile.avatarModelUrl} mode={mode} gesture={gesture} speaking={speaking} />
          </Suspense>
        </ModelBoundary>
      ) : (
        builtIn
      )}
    </Canvas>
  );
}
