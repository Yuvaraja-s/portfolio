import { Suspense, useEffect, useRef } from "react";
import { Canvas } from "@react-three/fiber";
import { useIsMobile } from "../../hooks/useIsMobile";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";
import { bindPointer } from "../../lib/world";
import { intro } from "../../lib/intro";
import RoomEnv from "./RoomEnv";
import CameraRig from "./world/CameraRig";
import Starfield from "./world/Starfield";
import TravelMap from "./world/TravelMap";
import Shockwave from "./world/Shockwave";
import GiantType from "./world/GiantType";
import MorphCore from "./world/MorphCore";
import Nebula from "./world/Nebula";
import WarpStreaks from "./world/WarpStreaks";
import Mountains3D from "./world/Mountains3D";
import NightSky from "./world/NightSky";
import Mountains from "./Mountains";
import { Bloom } from "./world/PostFX";

const BG = "#06102a";

function StaticBackdrop() {
  return (
    <div
      className="fixed inset-0 -z-10"
      style={{
        backgroundColor: BG,
        backgroundImage:
          "radial-gradient(circle at 70% 30%, rgba(228,18,58,0.1), transparent 45%), radial-gradient(circle at 20% 80%, rgba(31,111,255,0.1), transparent 50%)",
      }}
    >
      <Mountains still />
    </div>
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
    const base = isMobile ? 0.14 : 0.08;
    const max = isMobile ? 0.36 : 0.3;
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
  return <div ref={ref} className="pointer-events-none absolute inset-0" style={{ background: "#040a1c" }} />;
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
        camera={{ position: [0, 0, 9], fov: 55, near: 0.1, far: 160 }}
        onCreated={() => {
          // Two frames in, the scene (and its shaders) have actually drawn.
          requestAnimationFrame(() => requestAnimationFrame(() => intro.markWorldReady()));
        }}
      >
        <color attach="background" args={[BG]} />
        <fog attach="fog" args={["#0c1a45", 18, 70]} />
        <RoomEnv intensity={0.9} />
        <ambientLight intensity={0.3} />
        <directionalLight position={[6, 8, 4]} intensity={1.2} color="#ffffff" />
        <pointLight position={[-10, 6, -60]} intensity={50} distance={70} color="#99ecff" />
        <pointLight position={[10, 6, -130]} intensity={50} distance={70} color="#ffffff" />

        <CameraRig />
        <Nebula />
        <NightSky />
        <Mountains3D compact={isMobile} />
        <Starfield count={isMobile ? 2200 : 4500} />
        <WarpStreaks count={isMobile ? 350 : 800} />
        {!isMobile && <Bloom />}
        <Suspense fallback={null}>
          <Shockwave />
          <TravelMap compact={isMobile} />
          {/* On phones each word is scaled to fit the screen width and kept faint. */}
          <GiantType size={4.6} maxOpacity={isMobile ? 0.4 : 0.32} fit={isMobile} />
          <MorphCore count={isMobile ? 2000 : 4200} compact={isMobile} />
        </Suspense>
      </Canvas>
      <Scrim isMobile={isMobile} />
    </div>
  );
}
