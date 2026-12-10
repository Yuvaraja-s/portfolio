import { useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useIsMobile } from "../../hooks/useIsMobile";
import { bindPointer, world } from "../../lib/world";
import { intro } from "../../lib/intro";
import { isOff } from "../../lib/testSwitches";
import RoomEnv from "../shared/RoomEnv";
import AdaptiveQuality from "../shared/AdaptiveQuality";
import CameraRig from "./CameraRig";
import Starfield from "./Starfield";
import Ocean from "./Ocean";
import SeaStacks from "./SeaStacks";
import NightSky from "./NightSky";
import PostFX from "./PostFX";
import SurfaceBelow from "./SurfaceBelow";
import LightShafts from "./LightShafts";
import Thermoclines from "./Thermoclines";
import MarineSnow from "./MarineSnow";
import Biolume from "./Biolume";
import Seabed from "./Seabed";
import ProjectLights from "./ProjectLights";
import Bubbles from "./Bubbles";
import { depthNorm } from "./depth";
import { grade, waterColor } from "./waterGrade";
import { diveQuality, isPhoneClass } from "./quality";

const BG = "#000000";
const FOG = "#0c0f15";
const SKY_BG = new THREE.Color(BG);
const SKY_FOG = new THREE.Color(FOG);
const accent = new THREE.Color();

/**
 * Colour of the world by depth: above the surface the night sky and its haze;
 * below it the water, darker and closer the deeper you go. Runs right after
 * the camera so every effect this frame reads the same grade.
 */
function WaterGrade() {
  const scene = useThree((s) => s.scene);
  useFrame(() => {
    const n = depthNorm(world.depth);
    const u = world.under;
    waterColor(n, grade.water);
    // The picked project's colour tints the water around the projects stop (at most 25 %).
    if (world.sceneAccent) {
      const near = 1 - THREE.MathUtils.smoothstep(Math.abs(world.station - 5), 0.3, 0.9);
      // Towards a darkened accent, so the deep stays dark: ruby reads as wine, platinum as a grey lift.
      if (near > 0) grade.water.lerp(accent.set(world.sceneAccent).multiplyScalar(0.08), 0.25 * near);
    }
    grade.display.copy(grade.water).convertLinearToSRGB();
    grade.norm = n;
    grade.under = u;
    if (scene.background instanceof THREE.Color) scene.background.copy(SKY_BG).lerp(grade.water, u);
    if (scene.fog instanceof THREE.Fog) {
      scene.fog.color.copy(SKY_FOG).lerp(grade.water, u);
      scene.fog.near = THREE.MathUtils.lerp(18, 2, u);
      scene.fog.far = THREE.MathUtils.lerp(70, 56 - 22 * n, u);
    }
  });
  return null;
}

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

/**
 * The Dive: the fixed, full-screen 3D world behind the page. Scrolling moves
 * the camera from section to section; see CameraRig and stations.ts.
 */
export default function DiveWorld() {
  // Layout (the scrim) follows the window; the GPU tier follows the device and is fixed for the visit.
  const isMobile = useIsMobile();
  const [phone] = useState(() => isPhoneClass(window.screen.width, window.screen.height));
  const q = diveQuality(phone);

  useEffect(bindPointer, []);

  // 100lvh: a phone's URL bar showing or hiding must not resize (and re-render) the canvas.
  return (
    <div className="fixed inset-x-0 top-0 -z-10 h-screen supports-[height:100lvh]:h-[100lvh]" aria-hidden>
      {/* Phones render straight to the screen except while crossing the surface (composer). The sea shaders
          skip tone mapping, so with it off on phones both paths match and the crossing doesn't dim. */}
      <Canvas
        flat={phone}
        dpr={[1, phone ? 1.25 : 1.75]}
        gl={{ antialias: !phone, powerPreference: "high-performance" }}
        camera={{ position: [0, 0, 9], fov: 55, near: 0.1, far: 160 }}
        onCreated={() => {
          // Two frames in, the scene (and its shaders) have actually drawn.
          requestAnimationFrame(() => requestAnimationFrame(() => intro.markWorldReady()));
        }}
      >
        <color attach="background" args={[BG]} />
        <fog attach="fog" args={[FOG, 18, 70]} />
        <RoomEnv intensity={0.9} />
        <ambientLight intensity={0.3} />
        <directionalLight position={[6, 8, 4]} intensity={1.2} color="#ffffff" />
        <pointLight position={[-10, 6, -60]} intensity={50} distance={70} color="#e0213f" />
        <pointLight position={[10, 6, -130]} intensity={50} distance={70} color="#d9dee6" />

        <AdaptiveQuality min={phone ? 0.75 : 1} max={phone ? 1.25 : 1.75} />
        <CameraRig />
        <WaterGrade />
        <NightSky />
        <Ocean seg={q.oceanSeg} />
        <SurfaceBelow seg={q.surfaceSeg} />
        <SeaStacks compact={phone} />
        <Starfield count={q.stars} />
        {!isOff("shafts") && <LightShafts count={q.shafts} />}
        {!isOff("shafts") && <Thermoclines />}
        {!isOff("snow") && <MarineSnow count={q.snow} />}
        {!isOff("bio") && <Biolume count={q.bio} />}
        {!isOff("seabed") && <Seabed seg={q.seabedSeg} />}
        <ProjectLights />
        <Bubbles count={q.bubbles} />
        {(q.bloom || !isOff("waterline")) && <PostFX bloom={q.bloom} waterline={!isOff("waterline")} />}
      </Canvas>
      <Scrim isMobile={isMobile} />
    </div>
  );
}
