import { Suspense, useEffect, useRef } from "react";
import { Canvas } from "@react-three/fiber";
import { useIsMobile } from "../../hooks/useIsMobile";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";
import { bindPointer } from "../../lib/world";
import { intro } from "../../lib/intro";
import { isOff } from "../../lib/testSwitches";
import RoomEnv from "./RoomEnv";
import AdaptiveQuality from "./AdaptiveQuality";
import CameraRig from "./world/CameraRig";
import SkyMood from "./world/SkyMood";
import Starfield from "./world/Starfield";
import Shockwave from "./world/Shockwave";
import GiantType from "./world/GiantType";
import MorphCore from "./world/MorphCore";
import WarpStreaks from "./world/WarpStreaks";
import Ocean from "./world/Ocean";
import SeaStacks from "./world/SeaStacks";
import NightSky from "./world/NightSky";
import Seascape from "./Seascape";
import { Bloom } from "./world/PostFX";

const BG = "#000000";

function StaticBackdrop() {
  return (
    <div
      className="fixed inset-0 -z-10"
      style={{
        backgroundColor: BG,
        backgroundImage:
          "radial-gradient(circle at 54% 14%, rgba(238,242,247,0.2), transparent 22%), linear-gradient(#040507, #10141c 62%, #08090c)",
      }}
    >
      <Seascape />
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
    const base = isMobile ? 0.1 : 0.05;
    const max = isMobile ? 0.28 : 0.22;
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
  return <div ref={ref} className="pointer-events-none absolute inset-0" style={{ background: "#0b0b0d" }} />;
}

export default function World() {
  const isMobile = useIsMobile();
  const reducedMotion = usePrefersReducedMotion();

  useEffect(bindPointer, []);

  useEffect(() => {
    if (reducedMotion || isOff("world")) intro.markWorldReady();
  }, [reducedMotion]);

  if (reducedMotion || isOff("world")) return <StaticBackdrop />;

  // 100lvh: a phone's URL bar showing or hiding must not resize (and re-render) the canvas.
  return (
    <div className="fixed inset-x-0 top-0 -z-10 h-screen supports-[height:100lvh]:h-[100lvh]" aria-hidden>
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
        <fog attach="fog" args={["#0c0f15", 18, 70]} />
        <RoomEnv intensity={0.9} />
        <ambientLight intensity={0.3} />
        <directionalLight position={[6, 8, 4]} intensity={1.2} color="#ffffff" />
        <pointLight position={[-10, 6, -60]} intensity={50} distance={70} color="#e0213f" />
        <pointLight position={[10, 6, -130]} intensity={50} distance={70} color="#d9dee6" />

        <AdaptiveQuality min={isMobile ? 0.75 : 1} max={isMobile ? 1.25 : 1.75} />
        <CameraRig />
        <SkyMood />
        <NightSky />
        <Ocean compact={isMobile} />
        <SeaStacks compact={isMobile} />
        <Starfield count={isMobile ? 2200 : 4500} />
        <WarpStreaks count={isMobile ? 350 : 800} />
        {!isMobile && <Bloom />}
        <Suspense fallback={null}>
          <Shockwave />
          {/* On phones each word is scaled to fit the screen width and kept faint. */}
          <GiantType size={4.6} maxOpacity={isMobile ? 0.6 : 0.7} fit={isMobile} />
          <MorphCore compact={isMobile} />
        </Suspense>
      </Canvas>
      <Scrim isMobile={isMobile} />
    </div>
  );
}
