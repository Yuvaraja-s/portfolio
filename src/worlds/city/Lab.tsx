import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { world } from "../../lib/world";
import { stackLayers } from "../../data/resume";
import { LAB_ORIGIN } from "./choreography";
import { holoLayout } from "./holo";
import { ModelInstances } from "./ModelInstances";
import { useCityTexture } from "./useCityTexture";

/** The room: 24 m square, 6.5 m high, round the lab's floor centre (a little deeper towards the camera's side). */
const W = 24, H = 6.5, D = 24, DZ = 0.5;
const RED = new THREE.Color("#e32636");
const BONE = new THREE.Color("#f4f1ee");
/** The six stack layers on six holo panels, 4.6 m out, centred 1.95 m up. */
const PANEL = { w: 1.4, h: 2.1, r: 4.6, y: 1.95 };
const COL = { w: 256, h: 384 };

const at = (x: number, y: number, z: number, ry = 0, s = 1) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(s, s, s));

/** The six panels' faces, side by side on one canvas: the layer's number, its name and its tools (decoration: the page carries the real list). */
function drawPanels(canvas: HTMLCanvasElement) {
  const g = canvas.getContext("2d");
  if (!g) return;
  g.clearRect(0, 0, canvas.width, canvas.height);
  const layers = [...stackLayers].reverse();
  layers.forEach((l, i) => {
    const x0 = i * COL.w;
    g.save();
    g.translate(x0, 0);
    g.fillStyle = "#fff";
    g.font = "500 15px 'JetBrains Mono Variable', ui-monospace, monospace";
    g.fillText(`LAYER ${String(i + 1).padStart(2, "0")}`, 22, 40);
    g.font = "44px 'Bebas Neue', Impact, sans-serif";
    const words = l.label.toUpperCase().split(" ");
    let line = "", y = 88;
    for (const w of words) {
      const next = line ? `${line} ${w}` : w;
      if (g.measureText(next).width > COL.w - 40 && line) {
        g.fillText(line, 22, y);
        line = w;
        y += 40;
      } else line = next;
    }
    g.fillText(line, 22, y);
    g.fillRect(22, y + 16, 60, 2);
    g.font = "500 15px 'JetBrains Mono Variable', ui-monospace, monospace";
    g.globalAlpha = 0.8;
    l.skills.slice(0, 10).forEach((s, k) => g.fillText(s.length > 24 ? `${s.slice(0, 23)}…` : s, 22, y + 50 + k * 24));
    g.restore();
  });
}

const holoVertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const holoFragment = /* glsl */ `
uniform sampler2D uMap;
uniform vec2 uCell;
uniform float uTime, uSeed, uOpacity, uHit;
uniform vec3 uRed, uBone;
varying vec2 vUv;
void main() {
  vec2 uv = vUv;
  float e = min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y));
  float frame = smoothstep(0.018, 0.0, e);
  float corner = step(max(abs(uv.x - 0.5), abs(uv.y - 0.5)), 0.5) * step(0.42, max(abs(uv.x - 0.5), abs(uv.y - 0.5))) * step(0.40, min(abs(uv.x - 0.5), abs(uv.y - 0.5)));
  float text = texture2D(uMap, vec2(uCell.x + uv.x * uCell.y, uv.y)).a;
  float lines = 0.7 + 0.3 * sin(uv.y * 360.0 - uTime * 8.0);
  float sweep = smoothstep(0.06, 0.0, abs(fract(uv.y - uTime * 0.22 + uSeed) - 0.5));
  float flicker = 0.92 + 0.08 * sin(uTime * 31.0 + uSeed * 17.0);
  vec3 c = uRed * (0.07 + frame * 0.9 + corner * 0.6 + sweep * 0.22) + uBone * text * 0.85;
  gl_FragColor = vec4(c * lines * flicker * uOpacity * (1.0 + uHit * 0.8), 1.0);
}`;

const beamVertex = /* glsl */ `
varying float vY;
void main() {
  vY = uv.y;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const beamFragment = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
varying float vY;
void main() {
  gl_FragColor = vec4(uColor * (0.05 + 0.25 * (1.0 - vY)) * uOpacity, 1.0);
}`;

/**
 * The underground lab (chapter 03), drawn only while the choreography's set
 * is 1: a concrete room under fluorescent panels, two desks with a
 * microscope and a chemistry set, conduit round the walls, a red scan
 * sheet sweeping floor to ceiling, a scanner cone over the hero's pad, and
 * the six stack layers on holo panels in an arc behind the hero. Textures
 * and models load once the reader is near chapter 03; until then (or if
 * they fail) the room draws in flat colours.
 */
export default function Lab({ phone, room = true }: { phone: boolean; room?: boolean }) {
  const group = useRef<THREE.Group>(null);
  const [near, setNear] = useState(false);

  const built = useMemo(() => {
    const wall = new THREE.MeshStandardMaterial({ color: "#3a3b40", roughness: 0.92, metalness: 0, side: THREE.BackSide });
    const ceiling = new THREE.MeshStandardMaterial({ color: "#17181c", roughness: 1, side: THREE.BackSide });
    const floor = new THREE.MeshStandardMaterial({ color: "#2a2b30", roughness: 0.82, metalness: 0.05, side: THREE.BackSide });
    // The city's night sky lights everything through the scene's environment map: underground, only a trace of it.
    for (const m of [wall, ceiling, floor]) m.envMapIntensity = 0.12;
    const room = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), [wall, wall, ceiling, floor, wall, wall]);
    room.position.set(0, H / 2, DZ);

    const glow = (c: THREE.Color, k: number) => new THREE.MeshBasicMaterial({ color: c.clone().multiplyScalar(k), toneMapped: false, fog: false });
    const red = glow(RED, 3);
    const sheetMat = new THREE.MeshBasicMaterial({ color: RED, transparent: true, opacity: 0.05, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false });

    // The scan sheet: a faint red plane across the room with a bright line where it meets the walls.
    const scan = new THREE.Group();
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.1, D - 0.1), sheetMat);
    sheet.rotation.x = -Math.PI / 2;
    sheet.position.z = DZ;
    scan.add(sheet);
    const edge = new THREE.BoxGeometry(1, 0.025, 0.025);
    for (const [x, z, len, ry] of [
      [0, DZ - D / 2 + 0.03, W, 0],
      [0, DZ + D / 2 - 0.03, W, 0],
      [-W / 2 + 0.03, DZ, D, Math.PI / 2],
      [W / 2 - 0.03, DZ, D, Math.PI / 2],
    ]) {
      const m = new THREE.Mesh(edge, red);
      m.position.set(x, 0, z);
      m.rotation.y = ry;
      m.scale.x = len;
      scan.add(m);
    }

    // Conduit: three pipes along the back wall and down each side, with junction boxes.
    const steel = new THREE.MeshStandardMaterial({ color: "#2b2e35", roughness: 0.45, metalness: 0.8 });
    steel.envMapIntensity = 0.3;
    const pipeGeo = new THREE.CylinderGeometry(0.045, 0.045, 1, 10);
    const boxGeo = new THREE.BoxGeometry(0.42, 0.5, 0.16);
    const conduit = new THREE.Group();
    const back = DZ - D / 2 + 0.12;
    [5.15, 5.4, 5.65].forEach((y) => {
      const run = new THREE.Mesh(pipeGeo, steel);
      run.rotation.z = Math.PI / 2;
      run.scale.y = W - 0.3;
      run.position.set(0, y, back);
      conduit.add(run);
      for (const sx of [-1, 1]) {
        const side = new THREE.Mesh(pipeGeo, steel);
        side.rotation.x = Math.PI / 2;
        side.scale.y = D - 0.3;
        side.position.set(sx * (W / 2 - 0.12), y, DZ);
        conduit.add(side);
      }
    });
    for (const x of [-8, -2.5, 3, 8.5]) {
      const box = new THREE.Mesh(boxGeo, steel);
      box.position.set(x, 5.4, back + 0.05);
      conduit.add(box);
      const led = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.06), red);
      led.position.set(x + 0.12, 5.55, back + 0.14);
      conduit.add(led);
    }

    // The hero's pad: a red ring on the floor under a scanner cone from the ceiling.
    const pad = new THREE.Mesh(new THREE.RingGeometry(1.05, 1.15, 64), red);
    pad.rotation.x = -Math.PI / 2;
    pad.position.y = 0.012;
    const beamMat = new THREE.ShaderMaterial({
      uniforms: { uColor: { value: RED.clone() }, uOpacity: { value: 1 } },
      vertexShader: beamVertex,
      fragmentShader: beamFragment,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 1.1, H - 0.1, 48, 1, true), beamMat);
    beam.position.y = (H - 0.1) / 2;
    const unit = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.18, 24), new THREE.MeshStandardMaterial({ color: "#1c1d22", roughness: 0.4, metalness: 0.8 }));
    unit.position.y = H - 0.09;

    // Holo panels, one per stack layer, on an arc behind the hero.
    const canvas = document.createElement("canvas");
    canvas.width = COL.w * stackLayers.length;
    canvas.height = COL.h;
    drawPanels(canvas);
    const faces = new THREE.CanvasTexture(canvas);
    const panelGeo = new THREE.PlaneGeometry(PANEL.w, PANEL.h);
    const holo = new THREE.Group();
    const panelMats = holoLayout(stackLayers.length, PANEL.r).map((p, i, all) => {
      const mat = new THREE.ShaderMaterial({
        uniforms: {
          uMap: { value: faces },
          uCell: { value: new THREE.Vector2(i / all.length, 1 / all.length) },
          uTime: { value: 0 },
          uSeed: { value: i * 0.173 },
          uOpacity: { value: 1 },
          uHit: { value: 0 },
          uRed: { value: RED.clone() },
          uBone: { value: BONE.clone() },
        },
        vertexShader: holoVertex,
        fragmentShader: holoFragment,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const m = new THREE.Mesh(panelGeo, mat);
      m.position.set(p.x, PANEL.y + (i % 2 ? 0.12 : -0.06), p.z);
      m.rotation.y = p.yaw;
      holo.add(m);
      return mat;
    });

    return { room, wall, ceiling, floor, red, sheetMat, conduit, steel, scan, pad, beam, beamMat, unit, edge, faces, panelGeo, holo, panelMats, canvas };
  }, []);

  // The panel faces use the site's fonts: draw again once they are in.
  useEffect(() => {
    let alive = true;
    document.fonts?.ready.then(() => {
      if (!alive) return;
      drawPanels(built.canvas);
      built.faces.needsUpdate = true;
    });
    return () => {
      alive = false;
    };
  }, [built]);

  useEffect(
    () => () => {
      for (const o of [built.room, built.pad, built.beam, built.unit, ...built.scan.children, ...built.holo.children, ...built.conduit.children] as THREE.Mesh[]) {
        o.geometry.dispose();
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) m.dispose();
      }
      built.faces.dispose();
    },
    [built],
  );

  useCityTexture("concrete_wall_005.diff", phone, (t) => {
    t.repeat.set(6, 1.6);
    t.colorSpace = THREE.SRGBColorSpace;
  }, (t) => {
    built.wall.map = t;
    built.wall.color.set("#8a8c94");
    built.wall.needsUpdate = true;
  }, near && room);
  useCityTexture("concrete_wall_005.nor", phone, (t) => t.repeat.set(6, 1.6), (t) => {
    built.wall.normalMap = t;
    built.wall.needsUpdate = true;
  }, near && room);
  useCityTexture("concrete_tile_facade.diff", phone, (t) => {
    t.repeat.set(8, 8);
    t.colorSpace = THREE.SRGBColorSpace;
  }, (t) => {
    built.floor.map = t;
    built.floor.color.set("#4c4e56");
    built.floor.needsUpdate = true;
  }, near && room);

  const placed = useMemo(
    () => ({
      desks: [at(-6.6, 0, -2.4, Math.PI / 2), at(6.6, 0, -2.4, -Math.PI / 2)],
      microscope: [at(-6.5, 0.79, -2.9, Math.PI / 2)],
      chemistry: [at(6.5, 0.79, -2.2, -Math.PI / 2)],
      lights: [-6, 0, 6].flatMap((x) => [-4.5, 3.5].map((z) => at(x, H, z))),
    }),
    [],
  );

  const red = useRef<THREE.PointLight>(null);
  const white = useRef<THREE.PointLight>(null);
  const hit = useRef(0);

  useFrame((state, dt) => {
    const sc = world.scene;
    const inLab = sc?.set === 1;
    if (!near && (inLab || world.station >= 1.5)) setNear(true);
    if (group.current) group.current.visible = inLab;
    // The lights stay in the scene (so no shader recompiles at the cut) and go dark outside the lab.
    if (red.current) red.current.intensity = inLab ? 26 + 8 * Math.sin(state.clock.elapsedTime * 2.2) : 0;
    if (white.current) white.current.intensity = inLab ? 14 : 0;
    if (!inLab) return;

    const t = state.clock.elapsedTime;
    const fadeOut = 1 - (sc?.portal ?? 0);
    built.scan.position.y = 0.15 + (H - 0.3) * (0.5 - 0.5 * Math.cos(t * 0.55));
    built.beam.rotation.y = t * 0.8;
    built.beamMat.uniforms.uOpacity.value = (0.75 + 0.25 * Math.sin(t * 5)) * fadeOut;
    hit.current += ((sc?.hero === "webShot" ? 1 : 0) - hit.current) * Math.min(1, dt * 8);
    for (const m of built.panelMats) {
      m.uniforms.uTime.value = t;
      m.uniforms.uOpacity.value = fadeOut;
      m.uniforms.uHit.value = hit.current;
    }
  });

  return (
    <>
      <pointLight ref={red} position={[LAB_ORIGIN[0], LAB_ORIGIN[1] + 4.5, LAB_ORIGIN[2] - 2]} color={RED} intensity={0} distance={22} decay={1.6} />
      <pointLight ref={white} position={[LAB_ORIGIN[0], LAB_ORIGIN[1] + 6, LAB_ORIGIN[2] + 2]} color="#dfe6ff" intensity={0} distance={26} decay={1.6} />
      <group ref={group} name="lab" position={LAB_ORIGIN} visible={false}>
        {room && (
          <>
            <primitive object={built.room} />
            <primitive object={built.scan} />
            <primitive object={built.conduit} />
          </>
        )}
        <primitive object={built.pad} />
        <primitive object={built.beam} />
        <primitive object={built.unit} />
        <primitive object={built.holo} />
        {near && room && (
          <>
            <ModelInstances model="desk" bases={placed.desks} phone={phone} />
            <ModelInstances model="microscope" bases={placed.microscope} phone={phone} />
            <ModelInstances model="chemistry" bases={placed.chemistry} phone={phone} />
            <ModelInstances model="fluorescent" bases={placed.lights} phone={phone} />
          </>
        )}
      </group>
    </>
  );
}
