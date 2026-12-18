import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { bindPointer, world } from "../../lib/world";
import { intro } from "../../lib/intro";
import AdaptiveQuality from "../shared/AdaptiveQuality";
import { useTabVisible } from "../shared/useTabVisible";
import { cityQuality, isPhoneClass } from "./quality";
import CameraDirector from "./camera/CameraDirector";
import Skyline from "./Skyline";
import Streets from "./Streets";
import Rooftops from "./Rooftops";
import Traffic from "./Traffic";
import Hero from "./hero/Hero";
import PostFX, { postfx } from "./PostFX";
import { sense } from "../../components/hud/useSpiderSense";
import Webs from "./hero/Webs";
import Weather from "./Weather";
import Lab from "./Lab";
import Portal from "./Portal";
import Multiverse from "./Multiverse";
import { CityEnvironment } from "./env";
import { CITY, CITY_SEED, layoutSkyline } from "./skyline";
import type { SceneState } from "./choreography";
import { hasCity2 } from "./media";
import { cityLayers } from "./mediaMode";
import { isOff } from "../../lib/testSwitches";

const OBSIDIAN = "#08090c";

declare global {
  interface Window {
    /** Readouts for the browser checks: frames drawn, draw calls last frame, intro progress, station, choreography state. */
    __city?: { frames: () => number; calls: () => number; intro: () => number; station: () => number; scene: () => SceneState | null; groups: () => Record<string, number>; flash: () => number; cam: () => number[]; sense: () => { level: number; x: number; y: number; on: boolean; holding: boolean }; fx: () => { bloom: boolean; dof: number; glow: number } };
  }
}

/** Counts drawn frames and exposes renderer stats for the checks. */
function Probe() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    let frames = 0;
    const groups = () => {
      const out: Record<string, number> = {};
      for (const c of scene.children) {
        if (!c.name) continue;
        let n = 0;
        c.traverseVisible((o) => void ((o as THREE.Mesh).isMesh || (o as THREE.Points).isPoints ? n++ : 0));
        out[c.name] = n;
      }
      return out;
    };
    const api = { frames: () => frames, calls: () => gl.info.render.calls, intro: () => world.intro, station: () => world.station, scene: () => world.scene, groups, flash: () => world.flash, cam: () => camera.position.toArray(), sense: () => ({ level: world.sense, x: sense.ndc.x, y: sense.ndc.y, on: sense.ndc.on, holding: sense.holding }), fx: () => ({ ...postfx }) };
    window.__city = api;
    probeTick = () => void frames++;
    return () => {
      if (window.__city === api) delete window.__city;
      probeTick = () => {};
    };
  }, [gl, scene, camera]);
  useFrame(() => probeTick());
  return null;
}
let probeTick = () => {};

/**
 * The Dark Web: the fixed, full-screen night city behind the page. One
 * persistent canvas; scrolling moves the camera through the six chapters.
 */
export default function CityWorld() {
  // The GPU tier follows the device and is fixed for the visit.
  const [q] = useState(() =>
    cityQuality({
      phone: isPhoneClass(window.screen.width, window.screen.height),
      cores: navigator.hardwareConcurrency || 4,
      dpr: window.devicePixelRatio || 1,
    }),
  );
  const visible = useTabVisible();
  const towers = useMemo(() => layoutSkyline(CITY_SEED, { ...CITY, count: q.towers }), [q.towers]);
  const phone = q.tier === "low";
  const fade = useRef<HTMLDivElement>(null);
  // Over the photographic pictures the canvas is transparent and draws only the live pieces.
  const [media] = useState(() => hasCity2() && !isOff("media"));
  const L = cityLayers(media);

  useEffect(bindPointer, []);
  useEffect(() => {
    world.sceneLive = true;
    return () => {
      world.sceneLive = false;
    };
  }, []);

  // 100lvh: a phone's URL bar showing or hiding must not resize (and re-render) the canvas.
  return (
    <div className="fixed inset-x-0 top-0 -z-10 h-screen supports-[height:100lvh]:h-[100lvh]" aria-hidden data-city-quality={q.tier} data-city-media={media ? "1" : "0"}>
      <Canvas
        frameloop={visible ? "always" : "never"}
        dpr={q.dpr}
        gl={{ antialias: q.tier !== "low", powerPreference: "high-performance", alpha: media, premultipliedAlpha: true }}
        camera={{ position: [0, 64, 16], fov: 50, near: 0.1, far: 2000 }}
        onCreated={() => {
          // Two frames in, the scene (and its shaders) have actually drawn.
          requestAnimationFrame(() => requestAnimationFrame(() => intro.markWorldReady()));
        }}
      >
        {!media && <color attach="background" args={[OBSIDIAN]} />}
        <ambientLight intensity={0.25} color="#8a90a0" />
        <Probe />
        <CameraDirector fade={fade} match={media} />
        <AdaptiveQuality min={1} max={q.dpr[1]} />
        <Weather rain={media ? Math.floor(q.rain * 0.4) : q.rain} sky={L.sky} />
        <CityEnvironment phone={phone} />
        {L.skyline && <Skyline towers={towers} phone={phone} />}
        {L.streets && <Streets phone={phone} />}
        {L.rooftops && <Rooftops towers={towers} phone={phone} props={q.props} />}
        {L.traffic && <Traffic towers={towers} phone={phone} />}
        {L.lab && <Lab phone={phone} room={L.labRoom} />}
        {L.multiverse && <Multiverse sky={L.multiverseSky} />}
        {L.hero && <Hero phone={phone} />}
        {L.webs && <Webs />}
        {L.portal && <Portal />}
        <PostFX bloom={q.bloom} dof={q.dof} lite={q.tier === "low"} media={media} />
      </Canvas>
      {media && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
          <div className="city-grain" />
        </div>
      )}
      {/* The choreography's fade to black (intro, chapter cuts, behind the contact page). */}
      <div ref={fade} className="pointer-events-none absolute inset-0 bg-black" />
    </div>
  );
}
