import { MutableRefObject, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { stackLayers } from "../../../data/resume";
import RoomEnv from "../../../worlds/shared/RoomEnv";
import AdaptiveQuality from "../../../worlds/shared/AdaptiveQuality";

export type LabMaterial = "glass" | "chrome" | "matte" | "iridescent";
export type LabLighting = "studio" | "neon" | "sunset" | "torch";

export type LabSettings = {
  material: LabMaterial;
  bodyColor: string;
  tintByLayer: boolean;
  lighting: LabLighting;
  lightAngle: number; // degrees
  explode: number; // 0..1, used when scrollDriven is false
  scrollDriven: boolean;
  autoRotate: boolean;
  rotation: number; // degrees, manual base rotation
  selected: number | null;
};

export type LabBridge = {
  /** The section element, for scroll-driven transforms. */
  section: MutableRefObject<HTMLElement | null>;
  /** The explode slider, so the canvas can move its thumb while scroll-driven. */
  explodeInput: MutableRefObject<HTMLInputElement | null>;
  /** One DOM label per layer, positioned from the canvas each frame. */
  labels: MutableRefObject<(HTMLDivElement | null)[]>;
};

const LAYER_H = 0.42;
const GAP = 0.07;
const SPREAD = 0.82;
const radiusOf = (i: number) => 1.7 - i * 0.09;

const smooth = (a: number, b: number, x: number) => {
  const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/**
 * Phones and tablets get a lighter engine. Real glass (transmission) renders
 * the scene a second time into a full-size buffer, and alongside the 3D world
 * behind the page it ran iOS Safari out of graphics memory.
 */
export const LITE =
  typeof window !== "undefined" && window.matchMedia("(hover: none), (max-width: 767px)").matches;

function makeBodyMaterial(kind: LabMaterial, color: string) {
  const base = { color: new THREE.Color(color) };
  switch (kind) {
    case "glass":
      if (LITE)
        return new THREE.MeshPhysicalMaterial({
          ...base,
          metalness: 0.1,
          roughness: 0.08,
          clearcoat: 1,
          transparent: true,
          opacity: 0.55,
        });
      return new THREE.MeshPhysicalMaterial({
        ...base,
        metalness: 0,
        roughness: 0.06,
        transmission: 1,
        thickness: 0.9,
        ior: 1.45,
        clearcoat: 1,
        attenuationColor: new THREE.Color(color),
        attenuationDistance: 2.5,
      });
    case "chrome":
      return new THREE.MeshPhysicalMaterial({ ...base, metalness: 1, roughness: 0.16, clearcoat: 0.6 });
    case "matte":
      return new THREE.MeshPhysicalMaterial({ ...base, metalness: 0, roughness: 0.88 });
    case "iridescent":
      return new THREE.MeshPhysicalMaterial({
        ...base,
        metalness: 0.65,
        roughness: 0.14,
        iridescence: 1,
        iridescenceIOR: 1.6,
        iridescenceThicknessRange: [180, 820],
        clearcoat: 1,
      });
  }
}

type LightRig = {
  ambient: [string, number];
  key: [string, number];
  fill: [string, number];
  rimA: [string, number];
  rimB: [string, number];
  torch: number;
  env: number;
};

const LIGHTING: Record<LabLighting, LightRig> = {
  studio: { ambient: ["#ffffff", 0.45], key: ["#ffffff", 2.4], fill: ["#d5d1c9", 0.7], rimA: ["#e0213f", 8], rimB: ["#d9dee6", 8], torch: 0, env: 1 },
  neon: { ambient: ["#2a2a2e", 0.12], key: ["#ffffff", 0.2], fill: ["#e0213f", 0.4], rimA: ["#e0213f", 70], rimB: ["#e0213f", 70], torch: 0, env: 0.25 },
  sunset: { ambient: ["#e0213f", 0.25], key: ["#e0213f", 3], fill: ["#e0213f", 1.1], rimA: ["#e0213f", 14], rimB: ["#d9dee6", 10], torch: 0, env: 0.5 },
  torch: { ambient: ["#141416", 0.05], key: ["#ffffff", 0], fill: ["#e0213f", 0.12], rimA: ["#e0213f", 3], rimB: ["#d9dee6", 3], torch: 90, env: 0.12 },
};

const tmpColor = new THREE.Color();
const tmpVec = new THREE.Vector3();
const tmpRight = new THREE.Vector3();
/** Current explode amount, shared so the orbit target can follow the stack's centre. */
const explodeShared = { value: 1 };

function Lights({ settings }: { settings: LabSettings }) {
  const ambient = useRef<THREE.AmbientLight>(null);
  const key = useRef<THREE.DirectionalLight>(null);
  const fill = useRef<THREE.DirectionalLight>(null);
  const rimA = useRef<THREE.PointLight>(null);
  const rimB = useRef<THREE.PointLight>(null);
  const torch = useRef<THREE.SpotLight>(null);
  const scene = useThree((s) => s.scene);

  useFrame((state, delta) => {
    const rig = LIGHTING[settings.lighting];
    const k = 1 - Math.exp(-4 * delta);
    const blend = (light: THREE.Light | null, [c, i]: [string, number]) => {
      if (!light) return;
      light.color.lerp(tmpColor.set(c), k);
      light.intensity = THREE.MathUtils.lerp(light.intensity, i, k);
    };
    blend(ambient.current, rig.ambient);
    blend(key.current, rig.key);
    blend(fill.current, rig.fill);
    blend(rimA.current, rig.rimA);
    blend(rimB.current, rig.rimB);
    scene.environmentIntensity = THREE.MathUtils.lerp(scene.environmentIntensity, rig.env, k);

    const a = THREE.MathUtils.degToRad(settings.lightAngle);
    key.current?.position.set(Math.cos(a) * 6, 6, Math.sin(a) * 6);
    rimA.current?.position.set(Math.cos(a + 2.4) * 4, 2.5, Math.sin(a + 2.4) * 4);
    rimB.current?.position.set(Math.cos(a - 2.4) * 4, 0.6, Math.sin(a - 2.4) * 4);

    if (torch.current) {
      torch.current.intensity = THREE.MathUtils.lerp(torch.current.intensity, rig.torch, k);
      // The torch follows the pointer across the canvas.
      tmpVec.set(state.pointer.x, state.pointer.y, 0.5).unproject(state.camera);
      tmpVec.sub(state.camera.position).normalize();
      torch.current.position.copy(state.camera.position);
      torch.current.target.position.copy(state.camera.position).addScaledVector(tmpVec, 8);
      torch.current.target.updateMatrixWorld();
    }
  });

  return (
    <>
      <ambientLight ref={ambient} intensity={0.4} />
      <directionalLight ref={key} intensity={2} />
      <directionalLight ref={fill} position={[-5, 2, -3]} intensity={0.6} />
      <pointLight ref={rimA} intensity={8} distance={14} />
      <pointLight ref={rimB} intensity={8} distance={14} />
      <spotLight ref={torch} intensity={0} angle={0.32} penumbra={0.55} distance={20} color="#fbf3e2" />
    </>
  );
}

function Controls({ autoRotate }: { autoRotate: boolean }) {
  const camera = useThree((s) => s.camera);
  const dom = useThree((s) => s.gl.domElement);
  const controls = useMemo(() => {
    const c = new OrbitControls(camera, dom);
    c.enableDamping = true;
    c.dampingFactor = 0.08;
    c.enablePan = false;
    c.minDistance = 6;
    c.maxDistance = 13;
    c.minPolarAngle = 0.35;
    c.maxPolarAngle = Math.PI / 1.85;
    c.autoRotateSpeed = 2.2;
    c.target.set(0, 1.4, 0);
    return c;
  }, [camera, dom]);

  useEffect(() => {
    // Let vertical swipes keep scrolling the page on touch screens.
    dom.style.touchAction = "pan-y";
    return () => controls.dispose();
  }, [controls, dom]);

  // On narrow canvases, shift the view (not the orbit) so the machine sits
  // left of centre and its layer labels have room on the right.
  const size = useThree((s) => s.size);
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    if (size.width < 560) {
      cam.setViewOffset(size.width, size.height, size.width * 0.2, 0, size.width, size.height);
    } else {
      cam.clearViewOffset();
    }
    cam.updateProjectionMatrix();
  }, [camera, size.width, size.height]);

  useFrame((_, delta) => {
    controls.autoRotate = autoRotate;
    controls.target.y = THREE.MathUtils.damp(controls.target.y, 1.3 + explodeShared.value * 1.15, 4, delta);
    controls.update();
  });

  return null;
}

/** Soft radial glow under the machine, standing in for a contact shadow. */
function Platform() {
  const texture = useMemo(() => {
    const size = 256;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      g.addColorStop(0, "rgba(217,222,230,0.55)");
      g.addColorStop(0.35, "rgba(224,33,63,0.22)");
      g.addColorStop(1, "rgba(11,11,13,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
    }
    return new THREE.CanvasTexture(canvas);
  }, []);

  return (
    <group position={[0, -0.32, 0]}>
      <mesh rotation-x={-Math.PI / 2}>
        <planeGeometry args={[7, 7]} />
        <meshBasicMaterial map={texture} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.01}>
        <ringGeometry args={[2.25, 2.3, 96]} />
        <meshBasicMaterial color="#d9dee6" transparent opacity={0.5} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.01}>
        <ringGeometry args={[2.7, 2.72, 96]} />
        <meshBasicMaterial color="#e0213f" transparent opacity={0.35} />
      </mesh>
    </group>
  );
}

type EngineProps = {
  settings: LabSettings;
  bridge: LabBridge;
  onSelect: (i: number | null) => void;
};

function Engine({ settings, bridge, onSelect }: EngineProps) {
  const root = useRef<THREE.Group>(null);
  const layerRefs = useRef<(THREE.Group | null)[]>([]);
  const spine = useRef<THREE.Mesh>(null);
  const explodeNow = useRef(settings.scrollDriven ? 1 : settings.explode);
  const scrollSpin = useRef(0);
  const [hovered, setHovered] = useState<number | null>(null);
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);

  const geometries = useMemo(
    () =>
      stackLayers.map((_, i) => {
        const r = radiusOf(i);
        return {
          body: new THREE.CylinderGeometry(r, r, LAYER_H, 6, 1),
          edges: new THREE.EdgesGeometry(new THREE.CylinderGeometry(r * 1.002, r * 1.002, LAYER_H, 6, 1)),
          rim: new THREE.CylinderGeometry(r * 1.015, r * 1.015, 0.045, 6, 1, true),
        };
      }),
    []
  );

  const chipGeometry = useMemo(() => new THREE.BoxGeometry(0.17, 0.12, 0.17), []);

  const bodyMaterials = useMemo(
    () => stackLayers.map((l) => makeBodyMaterial(settings.material, settings.tintByLayer ? l.color : settings.bodyColor)),
    [settings.material, settings.bodyColor, settings.tintByLayer]
  );

  useEffect(() => () => bodyMaterials.forEach((m) => m.dispose()), [bodyMaterials]);

  const accentMaterials = useMemo(
    () =>
      stackLayers.map((l) => ({
        line: new THREE.LineBasicMaterial({ color: l.color, transparent: true, opacity: 0.9 }),
        glow: new THREE.MeshStandardMaterial({ color: l.color, emissive: l.color, emissiveIntensity: 1.4, side: THREE.DoubleSide }),
      })),
    []
  );

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const g = root.current;
    if (!g) return;

    // Scroll-based transformation: arrives exploded, assembles while centred,
    // then breaks apart again as it leaves.
    let targetExplode = settings.explode;
    let p = 0.5;
    const sec = bridge.section.current;
    if (sec) {
      const rect = sec.getBoundingClientRect();
      const vh = window.innerHeight;
      p = THREE.MathUtils.clamp((vh - rect.top) / (vh + rect.height), 0, 1);
    }
    if (settings.scrollDriven) {
      targetExplode = THREE.MathUtils.clamp(1 - smooth(0.18, 0.42, p) + smooth(0.72, 0.95, p), 0, 1);
      scrollSpin.current = (p - 0.5) * Math.PI * 1.6;
    }
    explodeNow.current = THREE.MathUtils.damp(explodeNow.current, targetExplode, 5, delta);
    const e = explodeNow.current;
    explodeShared.value = e;
    const slider = bridge.explodeInput.current;
    if (slider && document.activeElement !== slider) slider.value = String(Math.round(e * 100));

    const baseRot = THREE.MathUtils.degToRad(settings.rotation);
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, baseRot + (settings.scrollDriven ? scrollSpin.current : 0), 4, delta);
    g.scale.setScalar(1 - e * 0.28);

    const t = state.clock.elapsedTime;
    layerRefs.current.forEach((layer, i) => {
      if (!layer) return;
      const sel = settings.selected === i;
      const assembledY = LAYER_H / 2 + i * (LAYER_H + GAP);
      layer.position.y = THREE.MathUtils.damp(layer.position.y, assembledY + e * i * SPREAD + Math.sin(t * 1.4 + i) * 0.03 * e, 6, delta);
      layer.rotation.y = THREE.MathUtils.damp(layer.rotation.y, e * (i - 2.5) * 0.22, 4, delta);
      layer.position.x = THREE.MathUtils.damp(layer.position.x, sel ? 0.55 : 0, 6, delta);
      const glow = accentMaterials[i].glow;
      const lit = sel || hovered === i ? 3 : settings.selected !== null ? 0.4 : 1.4;
      glow.emissiveIntensity = THREE.MathUtils.damp(glow.emissiveIntensity, lit, 6, delta);
    });

    if (spine.current) {
      const top = LAYER_H / 2 + 5 * (LAYER_H + GAP) + e * 5 * SPREAD;
      spine.current.scale.y = top + LAYER_H;
      spine.current.position.y = (top + LAYER_H / 2) / 2;
    }

    // Labels: project each layer's centre, pushed out along the camera's
    // right vector so they always sit to the right of the machine.
    tmpRight.set(1, 0, 0).applyQuaternion(camera.quaternion);
    bridge.labels.current.forEach((el, i) => {
      const layer = layerRefs.current[i];
      if (!el || !layer) return;
      tmpVec.set(0, 0, 0);
      layer.localToWorld(tmpVec);
      tmpVec.addScaledVector(tmpRight, (radiusOf(i) + 0.25) * g.scale.x);
      tmpVec.project(camera);
      const x = (tmpVec.x * 0.5 + 0.5) * size.width;
      const y = (-tmpVec.y * 0.5 + 0.5) * size.height;
      const show = settings.selected === i ? 1 : THREE.MathUtils.clamp((e - 0.2) * 2.5, 0, 1);
      el.style.transform = `translate(${x}px, ${y}px) translate(0, -50%)`;
      el.style.opacity = String(show);
    });
  });

  const over = (i: number) => (ev: ThreeEvent<PointerEvent>) => {
    ev.stopPropagation();
    setHovered(i);
    document.body.style.cursor = "pointer";
  };
  const out = () => {
    setHovered(null);
    document.body.style.cursor = "";
  };

  useEffect(() => () => void (document.body.style.cursor = ""), []);

  return (
    <group ref={root}>
      <mesh ref={spine}>
        <cylinderGeometry args={[0.16, 0.16, 1, 18]} />
        <meshStandardMaterial color="#d9dee6" emissive="#d9dee6" emissiveIntensity={2.2} />
      </mesh>
      {stackLayers.map((layer, i) => {
        const r = radiusOf(i);
        const chips = layer.skills.length;
        return (
          <group key={layer.key} ref={(el) => (layerRefs.current[i] = el)}>
            <mesh
              geometry={geometries[i].body}
              material={bodyMaterials[i]}
              onPointerOver={over(i)}
              onPointerOut={out}
              onClick={(ev) => {
                ev.stopPropagation();
                onSelect(settings.selected === i ? null : i);
              }}
            />
            <lineSegments geometry={geometries[i].edges} material={accentMaterials[i].line} />
            <mesh geometry={geometries[i].rim} material={accentMaterials[i].glow} />
            {/* one block per skill in this layer */}
            {Array.from({ length: chips }, (_, c) => {
              const a = (c / chips) * Math.PI * 2;
              const rr = r * 0.58;
              return (
                <mesh
                  key={c}
                  geometry={chipGeometry}
                  material={accentMaterials[i].glow}
                  position={[Math.cos(a) * rr, LAYER_H / 2 + 0.06, Math.sin(a) * rr]}
                  rotation-y={-a}
                />
              );
            })}
          </group>
        );
      })}
    </group>
  );
}

export default function StackEngine({
  settings,
  bridge,
  onSelect,
  active,
}: EngineProps & { active: boolean }) {
  return (
    <Canvas
      frameloop={active ? "always" : "never"}
      dpr={[1, LITE ? 1.25 : 1.75]}
      camera={{ position: [6.2, 4.2, 7.4], fov: 38, near: 0.1, far: 60 }}
      gl={{ antialias: !LITE, alpha: true }}
      onPointerMissed={() => onSelect(null)}
    >
      <AdaptiveQuality min={LITE ? 0.75 : 1} max={LITE ? 1.25 : 1.75} />
      <RoomEnv intensity={1} />
      <Lights settings={settings} />
      <Controls autoRotate={settings.autoRotate} />
      <Engine settings={settings} bridge={bridge} onSelect={onSelect} />
      <Platform />
    </Canvas>
  );
}
