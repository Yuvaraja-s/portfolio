import { Suspense, useEffect } from "react";
import { Canvas } from "@react-three/fiber";
import { useIsMobile } from "../../hooks/useIsMobile";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";
import { bindPointer } from "../../lib/world";
import RoomEnv from "./RoomEnv";
import CameraRig from "./world/CameraRig";
import ParticleField from "./world/ParticleField";
import Floaters from "./world/Floaters";
import GiantType from "./world/GiantType";
import MorphCore from "./world/MorphCore";

const BG = "#05070d";

function StaticBackdrop() {
  return (
    <div
      className="fixed inset-0 -z-10 bg-ink-950"
      style={{
        backgroundImage:
          "radial-gradient(circle at 70% 30%, rgba(228,18,58,0.18), transparent 45%), radial-gradient(circle at 20% 80%, rgba(31,111,255,0.2), transparent 50%)",
      }}
    />
  );
}

/**
 * The fixed, full-screen 3D world behind the page. Scrolling flies the camera
 * from section to section; see CameraRig and stations.ts.
 */
export default function World() {
  const isMobile = useIsMobile();
  const reducedMotion = usePrefersReducedMotion();

  useEffect(bindPointer, []);

  if (reducedMotion) return <StaticBackdrop />;

  return (
    <div className="fixed inset-0 -z-10" aria-hidden>
      <Canvas
        dpr={[1, isMobile ? 1.25 : 1.75]}
        gl={{ antialias: !isMobile, powerPreference: "high-performance" }}
        camera={{ position: [0, 0, 9], fov: 55, near: 0.1, far: 140 }}
      >
        <color attach="background" args={[BG]} />
        <fog attach="fog" args={[BG, 16, 62]} />
        <RoomEnv intensity={0.55} />
        <ambientLight intensity={0.3} />
        <directionalLight position={[6, 8, 4]} intensity={1.2} color="#ffffff" />
        <pointLight position={[-10, 2, -60]} intensity={60} distance={60} color="#e4123a" />
        <pointLight position={[10, -2, -130]} intensity={60} distance={60} color="#1f6fff" />

        <CameraRig />
        <Suspense fallback={null}>
          <ParticleField count={isMobile ? 1600 : 4200} />
          <Floaters count={isMobile ? 18 : 40} />
          <GiantType size={isMobile ? 3.2 : 4.6} maxOpacity={isMobile ? 0.4 : 0.7} />
          <MorphCore count={isMobile ? 2600 : 6500} compact={isMobile} />
        </Suspense>
      </Canvas>
    </div>
  );
}
