import { Suspense, useEffect, useRef } from "react";
import { Canvas } from "@react-three/fiber";
import { useIsMobile } from "../../hooks/useIsMobile";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";
import { bindPointer } from "../../lib/world";
import { intro } from "../../lib/intro";
import RoomEnv from "./RoomEnv";
import CameraRig from "./world/CameraRig";
import ParticleField from "./world/ParticleField";
import Floaters from "./world/Floaters";
import GiantType from "./world/GiantType";
import MorphCore from "./world/MorphCore";
import Nebula from "./world/Nebula";
import WarpStreaks from "./world/WarpStreaks";
import { Bloom, FogMood } from "./world/PostFX";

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
/**
 * Dims the 3D world behind the page so body copy stays readable. Lighter on
 * the hero (where the world is the show), darker once you're reading.
 */
function Scrim({ isMobile }: { isMobile: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const base = isMobile ? 0.2 : 0.18;
    const max = isMobile ? 0.5 : 0.5;
    let raf = 0;
    const update = () => {
      raf = 0;
      const p = Math.min(1, window.scrollY / (window.innerHeight * 0.8));
      if (ref.current) ref.current.style.opacity = String(base + (max - base) * p);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [isMobile]);
  return <div ref={ref} className="pointer-events-none absolute inset-0 bg-ink-950" />;
}

export default function World() {
  const isMobile = useIsMobile();
  const reducedMotion = usePrefersReducedMotion();

  useEffect(bindPointer, []);

  useEffect(() => {
    if (reducedMotion) intro.markWorldReady();
  }, [reducedMotion]);

  if (reducedMotion) return <StaticBackdrop />;

  return (
    <div className="fixed inset-0 -z-10" aria-hidden>
      <Canvas
        dpr={[1, isMobile ? 1.25 : 1.75]}
        gl={{ antialias: !isMobile, powerPreference: "high-performance" }}
        camera={{ position: [0, 0, 9], fov: 55, near: 0.1, far: 140 }}
        onCreated={() => {
          // Two frames in, the scene (and its shaders) have actually drawn.
          requestAnimationFrame(() => requestAnimationFrame(() => intro.markWorldReady()));
        }}
      >
        <color attach="background" args={[BG]} />
        <fog attach="fog" args={[BG, 16, 62]} />
        <RoomEnv intensity={0.55} />
        <ambientLight intensity={0.3} />
        <directionalLight position={[6, 8, 4]} intensity={1.2} color="#ffffff" />
        <pointLight position={[-10, 2, -60]} intensity={60} distance={60} color="#e4123a" />
        <pointLight position={[10, -2, -130]} intensity={60} distance={60} color="#1f6fff" />

        <CameraRig />
        <FogMood />
        <Nebula />
        <WarpStreaks count={isMobile ? 450 : 1100} />
        {!isMobile && <Bloom />}
        <Suspense fallback={null}>
          <ParticleField count={isMobile ? 900 : 1500} size={isMobile ? 21 : 15} />
          <Floaters count={isMobile ? 18 : 40} />
          {/* On phones each word is scaled to fit the screen width and kept faint. */}
          <GiantType size={4.6} maxOpacity={isMobile ? 0.4 : 0.32} fit={isMobile} />
          <MorphCore count={isMobile ? 2000 : 4200} compact={isMobile} />
        </Suspense>
      </Canvas>
      <Scrim isMobile={isMobile} />
    </div>
  );
}
