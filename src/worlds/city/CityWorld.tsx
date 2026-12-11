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
import { CityEnvironment } from "./env";
import { CITY, CITY_SEED, layoutSkyline } from "./skyline";
import type { SceneState } from "./choreography";

const OBSIDIAN = "#08090c";

/** A dome from obsidian overhead to a low red-orange city glow on the horizon. */
function Sky() {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { top: { value: new THREE.Color(OBSIDIAN) }, glow: { value: new THREE.Color("#3a1216") } },
        vertexShader: /* glsl */ `
          varying vec3 vDir;
          void main() {
            vDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }`,
        fragmentShader: /* glsl */ `
          uniform vec3 top;
          uniform vec3 glow;
          varying vec3 vDir;
          void main() {
            float h = clamp(vDir.y, -0.2, 1.0);
            vec3 c = mix(glow, top, smoothstep(-0.05, 0.45, h));
            gl_FragColor = vec4(c, 1.0);
            #include <colorspace_fragment>
          }`,
      }),
    [],
  );
  useEffect(() => () => mat.dispose(), [mat]);
  return (
    <mesh material={mat} renderOrder={-1}>
      <sphereGeometry args={[900, 32, 16]} />
    </mesh>
  );
}

declare global {
  interface Window {
    /** Readouts for the browser checks: frames drawn, draw calls last frame, intro progress, station, choreography state. */
    __city?: { frames: () => number; calls: () => number; intro: () => number; station: () => number; scene: () => SceneState | null; groups: () => Record<string, number> };
  }
}

/** Counts drawn frames and exposes renderer stats for the checks. */
function Probe() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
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
    const api = { frames: () => frames, calls: () => gl.info.render.calls, intro: () => world.intro, station: () => world.station, scene: () => world.scene, groups };
    window.__city = api;
    probeTick = () => void frames++;
    return () => {
      if (window.__city === api) delete window.__city;
      probeTick = () => {};
    };
  }, [gl, scene]);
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

  useEffect(bindPointer, []);
  useEffect(() => {
    world.sceneLive = true;
    return () => {
      world.sceneLive = false;
    };
  }, []);

  // 100lvh: a phone's URL bar showing or hiding must not resize (and re-render) the canvas.
  return (
    <div className="fixed inset-x-0 top-0 -z-10 h-screen supports-[height:100lvh]:h-[100lvh]" aria-hidden data-city-quality={q.tier}>
      <Canvas
        frameloop={visible ? "always" : "never"}
        dpr={q.dpr}
        gl={{ antialias: q.tier !== "low", powerPreference: "high-performance" }}
        camera={{ position: [0, 64, 16], fov: 50, near: 0.1, far: 2000 }}
        onCreated={() => {
          // Two frames in, the scene (and its shaders) have actually drawn.
          requestAnimationFrame(() => requestAnimationFrame(() => intro.markWorldReady()));
        }}
      >
        <color attach="background" args={[OBSIDIAN]} />
        <fogExp2 attach="fog" args={[OBSIDIAN, 0.0035]} />
        <ambientLight intensity={0.25} color="#8a90a0" />
        <directionalLight position={[-40, 80, 30]} intensity={0.6} color="#b8c4ff" />
        <Probe />
        <CameraDirector fade={fade} />
        <AdaptiveQuality min={1} max={q.dpr[1]} />
        <Sky />
        <CityEnvironment phone={phone} />
        <Skyline towers={towers} phone={phone} />
        <Streets phone={phone} />
        <Rooftops towers={towers} phone={phone} props={q.props} />
      </Canvas>
      {/* The choreography's fade to black (intro, chapter cuts, behind the contact page). */}
      <div ref={fade} className="pointer-events-none absolute inset-0 bg-black" />
    </div>
  );
}
