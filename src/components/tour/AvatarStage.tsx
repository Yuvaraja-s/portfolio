import { Component, Suspense, useEffect, useState, type ReactNode } from "react";
import { Canvas } from "@react-three/fiber";
import { profile } from "../../data/resume";
import type { Gesture } from "../../lib/tour";
import AiAvatar from "./AiAvatar";
import GltfAvatar from "./GltfAvatar";

export type AvatarMode = "travel" | "talk" | "done";

type Props = { mode: AvatarMode; gesture: Gesture; speaking: boolean };

let glbCheck: Promise<boolean> | null = null;

/**
 * True once we know public/avatar.glb really exists. Static hosts and the
 * dev server answer a missing file with an HTML page, so check the type.
 */
function useGlbAvailable(url: string) {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    glbCheck ??= fetch(url, { method: "HEAD" })
      .then((r) => r.ok && !(r.headers.get("content-type") ?? "").includes("text/html"))
      .catch(() => false);
    let alive = true;
    glbCheck.then((v) => alive && setOk(v));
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

/** Small transparent canvas that hosts the 3D tour guide. */
export default function AvatarStage({ mode, gesture, speaking }: Props) {
  const hasModel = useGlbAvailable(profile.avatarModelUrl);
  const builtIn = <AiAvatar mode={mode} gesture={gesture} speaking={speaking} />;

  return (
    <Canvas
      dpr={[1, 2]}
      gl={{ alpha: true, antialias: true }}
      camera={{ position: [0, 1.2, 5.4], fov: 30 }}
      style={{ pointerEvents: "none" }}
      onCreated={({ camera }) => camera.lookAt(0, 1.2, 0)}
    >
      <ambientLight intensity={0.75} />
      {/* Sky fill + a cool rim so dark outfits still read against the night background. */}
      <hemisphereLight args={["#e6f7ff", "#2a1222", 1.1]} />
      <directionalLight position={[-2.5, 2.5, -3]} intensity={2.2} color="#7fe9ff" />
      <directionalLight position={[1.5, 3.5, 4]} intensity={2.4} color="#fff4e8" />
      <pointLight position={[-2.2, 2, -0.5]} intensity={9} color="#e4123a" />
      <pointLight position={[2.2, 1.4, 1]} intensity={7} color="#4de3ff" />
      {hasModel ? (
        <ModelBoundary fallback={builtIn}>
          <Suspense fallback={builtIn}>
            <GltfAvatar url={profile.avatarModelUrl} mode={mode} gesture={gesture} speaking={speaking} />
          </Suspense>
        </ModelBoundary>
      ) : (
        builtIn
      )}
    </Canvas>
  );
}
