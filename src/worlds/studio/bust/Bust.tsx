import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { stackLayers } from "../../../data/resume";
import { CHAPTERS } from "../timeline";
import { studioBus } from "../bus";
import { orbitAt } from "./orbit";

const CHAPTER = CHAPTERS.findIndex((c) => c.id === "stack");
const DEPTH = 4.4;
const WORD_DEPTH = 9;
const LIME = "#d4fd61";
const BLUE = "#093e78";

/** Lime veins on black, drawn once (Canvas2D, 1024²): random walks, blurred into a glow. */
function veinMap(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 1024;
  const g = c.getContext("2d")!;
  g.fillStyle = "#000";
  g.fillRect(0, 0, 1024, 1024);
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  g.strokeStyle = "#fff";
  g.lineCap = "round";
  for (let k = 0; k < 26; k++) {
    let x = rnd() * 1024;
    let y = rnd() * 1024;
    let a = rnd() * Math.PI * 2;
    g.lineWidth = 0.8 + rnd() * 2.2;
    g.beginPath();
    g.moveTo(x, y);
    for (let s = 0; s < 90; s++) {
      a += (rnd() - 0.5) * 0.7;
      x += Math.cos(a) * 7;
      y += Math.sin(a) * 7;
      g.lineTo(x, y);
    }
    g.stroke();
  }
  g.filter = "blur(3px)";
  g.globalCompositeOperation = "lighter";
  g.drawImage(c, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

/** Stand-in until public/studio/bust.glb exists: an obsidian bust turned from a profile, lightly carved. */
function standInBust(): THREE.BufferGeometry {
  const profile: [number, number][] = [
    [0.001, -1.5], [1.25, -1.48], [1.32, -1.2], [1.18, -0.94], [0.8, -0.78], [0.44, -0.62], [0.36, -0.42], [0.37, -0.2],
    [0.5, -0.06], [0.62, 0.18], [0.67, 0.48], [0.62, 0.8], [0.47, 1.03], [0.24, 1.15], [0.001, 1.18],
  ];
  const geo = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 96);
  const p = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const head = v.y > -0.1 ? 1 : 0;
    // a face: flatter sides, a brow and a nose toward +z
    v.x *= head ? 0.86 : 1;
    const front = Math.max(0, v.z) / 0.7;
    v.z += head * front * 0.1 * Math.exp(-(((v.y - 0.32) / 0.16) ** 2)) * Math.exp(-((v.x / 0.12) ** 2));
    const n = Math.sin(v.x * 9.1 + v.y * 4.3) * Math.sin(v.z * 8.7 - v.y * 3.1) * 0.018;
    v.multiplyScalar(1 + n);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Chapter 03: the bust turns once through the stack; the group up now stands behind it in giant type. */
export default function Bust({ state }: { state: { chapter: number } }) {
  const gl = useThree((s) => s.gl);
  const size = useThree((s) => s.size);
  const group = useRef<THREE.Group>(null);
  const bust = useRef<THREE.Mesh>(null);
  const word = useRef<THREE.Mesh>(null);
  const [geo, setGeo] = useState<THREE.BufferGeometry>(() => standInBust());

  const env = useMemo(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const t = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
    return t;
  }, [gl]);
  const veins = useMemo(veinMap, []);
  const material = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: "#0b0c10",
        roughness: 0.18,
        metalness: 0,
        clearcoat: 1,
        clearcoatRoughness: 0.08,
        emissive: LIME,
        emissiveMap: veins,
        emissiveIntensity: 0.6,
        envMap: env,
        envMapIntensity: 0.55,
      }),
    [veins, env],
  );

  // The real bust (Task 6), when it has been made.
  useEffect(() => {
    let live = true;
    const url = `${import.meta.env.BASE_URL}studio/bust.glb`;
    fetch(url, { method: "HEAD" })
      .then((r) => (r.ok ? import("three/examples/jsm/loaders/GLTFLoader.js") : null))
      .then((m) => m && new m.GLTFLoader().loadAsync(url))
      .then((gltf) => {
        if (!live || !gltf) return;
        let found: THREE.BufferGeometry | null = null;
        gltf.scene.traverse((o) => void (!found && (o as THREE.Mesh).isMesh && (found = (o as THREE.Mesh).geometry)));
        if (found) {
          const g = found as THREE.BufferGeometry;
          if (!g.attributes.normal) g.computeVertexNormals(); // a mesh exported without normals would draw flat black
          setGeo(g);
        }
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);

  // The giant word: redrawn when the group changes.
  const wordCanvas = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 2048;
    c.height = 512;
    return c;
  }, []);
  const wordTex = useMemo(() => {
    const t = new THREE.CanvasTexture(wordCanvas);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [wordCanvas]);
  const shownLabel = useRef("");
  const drawWord = (label: string) => {
    const g = wordCanvas.getContext("2d")!;
    g.clearRect(0, 0, 2048, 512);
    g.fillStyle = "#f4f1ee";
    g.textAlign = "center";
    g.textBaseline = "middle";
    let px = 430;
    g.font = `${px}px "Bebas Neue", Impact, sans-serif`;
    while (g.measureText(label.toUpperCase()).width > 1960 && px > 120) g.font = `${(px -= 20)}px "Bebas Neue", Impact, sans-serif`;
    g.fillText(label.toUpperCase(), 1024, 280);
    wordTex.needsUpdate = true;
  };

  useEffect(
    () => () => {
      material.dispose();
      veins.dispose();
      env.dispose();
      wordTex.dispose();
    },
    [material, veins, env, wordTex],
  );

  useFrame(() => {
    const g = group.current;
    if (!g) return;
    g.visible = state.chapter === CHAPTER;
    if (!g.visible) return;
    const { local, label, out } = studioBus.stack;
    const { yaw } = orbitAt(local, stackLayers.length);
    if (bust.current) bust.current.rotation.y = yaw;
    if (label && label !== shownLabel.current) {
      shownLabel.current = label;
      drawWord(label);
    }
    // The word fills the view's width at its depth.
    const h = 2 * WORD_DEPTH * Math.tan((25 * Math.PI) / 180);
    const w = h * (size.width / size.height);
    word.current?.scale.set(w * 0.96, (w * 0.96) / 4, 1);
    // Portrait screens (phones): the view is narrow at a fixed vertical fov, so the bust is smaller and higher.
    if (bust.current) {
      const tall = size.width / size.height < 0.8;
      bust.current.scale.setScalar(tall ? 0.85 : 1.15);
      bust.current.position.y = (tall ? -0.2 : -0.55) - 1.2 * out;
      bust.current.visible = out < 1;
    }
  });

  return (
    <group ref={group} visible={false}>
      <directionalLight position={[-3, 2, 2]} intensity={1.4} color="#f4f1ee" />
      <directionalLight position={[3, 1.2, -5]} intensity={7} color={BLUE} />
      <pointLight position={[-2.5, -0.5, -6]} intensity={12} distance={9} color={BLUE} />
      <mesh ref={word} position={[0, 0.35, -WORD_DEPTH]} renderOrder={1}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={wordTex} transparent toneMapped={false} depthWrite={false} />
      </mesh>
      <mesh ref={bust} geometry={geo} material={material} position={[0, -0.55, -DEPTH]} scale={1.15} renderOrder={2} />
    </group>
  );
}
