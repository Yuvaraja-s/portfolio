import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { stackLayers } from "../../../data/resume";
import { CHAPTERS } from "../timeline";
import { studioBus } from "../bus";
import { orbitAt } from "./orbit";
import { toMaskUV } from "./visor";
import { VisorFluid } from "./visorFluid";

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

/** Under the shell: the same head as a lime wire cage, pulses running round it. */
function cageMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uH: { value: 1 }, uMask: { value: null as THREE.Texture | null }, uRes: { value: new THREE.Vector2(1, 1) } },
    vertexShader: /* glsl */ `
      varying vec3 vP; varying vec3 vN; varying vec3 vV;
      uniform float uH;
      void main() {
        vP = position / uH;
        vN = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vP; varying vec3 vN; varying vec3 vV;
      uniform float uTime; uniform sampler2D uMask; uniform vec2 uRes;
      float grid(float x) { float d = abs(fract(x) - 0.5); return 1.0 - smoothstep(0.0, fwidth(x) * 1.4, 0.5 - d); }
      void main() {
        // only ever seen through the opening
        if (texture2D(uMask, gl_FragCoord.xy / uRes).r < 0.3) discard;
        float rings = vP.y * 46.0;
        float ang = atan(vP.x, vP.z) / 6.2831853 * 96.0;
        float line = max(grid(rings), grid(ang) * 0.45);
        float pulse = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(ang * 0.6 - uTime * 2.4 + floor(rings) * 1.7), 6.0);
        float fres = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2);
        vec3 lime = vec3(0.831, 0.992, 0.380);
        vec3 blue = vec3(0.035, 0.243, 0.471);
        vec3 col = vec3(0.008, 0.012, 0.018) + blue * (0.25 + fres * 1.1) + lime * (line * pulse * 0.85 + fres * 0.3);
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
}

/** The liquid's wet shine over the whole view: light catching a film that the pointer creased. */
function streakMaterial(mask: THREE.Texture): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uMask: { value: mask }, uRes: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 }, uAspect: { value: 1 } },
    vertexShader: /* glsl */ `void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMask; uniform vec2 uRes; uniform float uTime, uAspect;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
      }
      float h(vec2 uv) {
        float m = texture2D(uMask, uv).r;
        // creases: the film wrinkles where it is wet
        return m + m * (noise(uv * vec2(uAspect, 1.0) * 38.0 + uTime * 0.2) - 0.5) * 0.25;
      }
      void main() {
        vec2 uv = gl_FragCoord.xy / uRes;
        float m = texture2D(uMask, uv).r;
        if (m < 0.01) discard;
        float e = 1.5 / 256.0;
        vec2 g = vec2(h(uv + vec2(e, 0.0)) - h(uv - vec2(e, 0.0)), h(uv + vec2(0.0, e)) - h(uv - vec2(0.0, e))) * 9.0;
        vec3 n = normalize(vec3(-g, 0.35));
        vec3 hv = normalize(vec3(-0.6, 0.8, 1.2));
        float spec = pow(max(dot(n, hv), 0.0), 90.0);
        float a = spec * smoothstep(0.02, 0.25, m) * 0.6;
        gl_FragColor = vec4(vec3(0.957, 0.945, 0.933) * a, 1.0);
      }`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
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
  const invalidate = useThree((s) => s.invalidate);
  const cage = useRef<THREE.Mesh>(null);
  const streaks = useRef<THREE.Mesh>(null);
  const fluid = useMemo(() => new VisorFluid(matchMedia("(prefers-reduced-motion: reduce)").matches), []);
  const cageMat = useMemo(cageMaterial, []);
  const streakMat = useMemo(() => streakMaterial(fluid.texture), [fluid]);
  const bufferSize = useMemo(() => new THREE.Vector2(), []);
  const visorUniforms = useMemo(
    () => ({ uVisor: { value: fluid.texture as THREE.Texture }, uVisorRes: { value: bufferSize } }),
    [fluid, bufferSize],
  );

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
  // The shell opens where the liquid is: a ragged hole, its lip lit lime.
  useMemo(() => {
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, visorUniforms);
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "void main() {",
          `uniform sampler2D uVisor; uniform vec2 uVisorRes;
float vHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(vHash(i), vHash(i + vec2(1, 0)), u.x), mix(vHash(i + vec2(0, 1)), vHash(i + vec2(1, 1)), u.x), u.y);
}
void main() {
  vec2 vUvS = gl_FragCoord.xy / uVisorRes;
  // a smoky, torn lip: the mask is broken up by two octaves of noise before the cut
  float vRag = vNoise(vUvS * vec2(uVisorRes.x / uVisorRes.y, 1.0) * 26.0) * 0.6 + vNoise(vUvS * vec2(uVisorRes.x / uVisorRes.y, 1.0) * 70.0) * 0.4;
  float vMask = texture2D(uVisor, vUvS).r * (0.7 + 0.6 * vRag);
  if (vMask > 0.5) discard;
  float vLip = smoothstep(0.3, 0.5, vMask);`,
        )
        .replace(
          "#include <emissivemap_fragment>",
          "#include <emissivemap_fragment>\n  totalEmissiveRadiance += vec3(0.831, 0.992, 0.380) * vLip * vLip * 2.4;",
        );
    };
    material.needsUpdate = true;
  }, [material, visorUniforms]);

  useEffect(() => {
    const w = window as unknown as { __visor?: unknown };
    w.__visor = { probe: (u: number, v: number) => fluid.probe(gl, [u, v]), active: () => fluid.active, hold: (on: boolean) => void (fluid.hold = on) };
    return () => void delete w.__visor;
  }, [fluid, gl]);

  // The pointer (or a dragging finger) is the brush, while the Stack is on screen.
  useEffect(() => {
    const el = gl.domElement;
    const at = (x: number, y: number) => {
      if (state.chapter !== CHAPTER) return fluid.lift();
      const r = el.getBoundingClientRect();
      fluid.move(toMaskUV(x - r.left, y - r.top, r.width, r.height), r.width / r.height);
      invalidate();
    };
    const move = (e: PointerEvent) => at(e.clientX, e.clientY);
    const touch = (e: TouchEvent) => e.touches[0] && at(e.touches[0].clientX, e.touches[0].clientY);
    const lift = () => fluid.lift();
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("touchmove", touch, { passive: true });
    window.addEventListener("touchend", lift, { passive: true });
    document.addEventListener("pointerleave", lift);
    window.addEventListener("blur", lift);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("touchmove", touch);
      window.removeEventListener("touchend", lift);
      document.removeEventListener("pointerleave", lift);
      window.removeEventListener("blur", lift);
    };
  }, [gl, fluid, state, invalidate]);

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
      fluid.dispose();
      cageMat.dispose();
      streakMat.dispose();
    },
    [material, veins, env, wordTex, fluid, cageMat, streakMat],
  );

  // The cage is sized to the head it sits in.
  useEffect(() => {
    geo.computeBoundingBox();
    const b = geo.boundingBox!;
    cageMat.uniforms.uH.value = Math.max(1e-3, b.max.y - b.min.y);
  }, [geo, cageMat]);

  useFrame((_, delta) => {
    const g = group.current;
    if (!g) return;
    g.visible = state.chapter === CHAPTER;
    if (!g.visible) {
      if (fluid.active) fluid.clear(gl);
      return;
    }
    const aspect = size.width / size.height;
    fluid.step(gl, delta, aspect);
    gl.getDrawingBufferSize(bufferSize);
    // the liquid ping-pongs between two targets: hand everyone this frame's one
    visorUniforms.uVisor.value = fluid.texture;
    streakMat.uniforms.uMask.value = fluid.texture;
    cageMat.uniforms.uMask.value = fluid.texture;
    cageMat.uniforms.uRes.value.copy(bufferSize);
    const open = fluid.active;
    if (cage.current) cage.current.visible = open;
    if (streaks.current) {
      streaks.current.visible = open && !fluid.reduced;
      const sh = 2 * Math.tan((25 * Math.PI) / 180);
      streaks.current.scale.set(sh * aspect, sh, 1);
      streakMat.uniforms.uRes.value.copy(bufferSize);
      streakMat.uniforms.uAspect.value = aspect;
      streakMat.uniforms.uTime.value += delta;
    }
    cageMat.uniforms.uTime.value += delta;
    if (open) invalidate();
    const { local, label } = studioBus.stack;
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
      bust.current.position.y = tall ? -0.2 : -0.55;
    }
    if (cage.current && bust.current) {
      cage.current.rotation.y = yaw;
      cage.current.position.copy(bust.current.position);
      cage.current.scale.copy(bust.current.scale).multiplyScalar(0.985);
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
      <mesh ref={cage} geometry={geo} material={cageMat} position={[0, -0.55, -DEPTH]} scale={1.13} renderOrder={2} visible={false} />
      <mesh ref={streaks} material={streakMat} position={[0, 0, -1]} renderOrder={20} visible={false} frustumCulled={false}>
        <planeGeometry args={[1, 1]} />
      </mesh>
    </group>
  );
}
