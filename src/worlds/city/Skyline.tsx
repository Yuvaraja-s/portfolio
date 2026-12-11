import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { world } from "../../lib/world";
import { rng } from "../../components/lab/shared/rng";
import { assetUrl } from "./assets";
import { CITY_SEED, type Tower } from "./skyline";

/** Façade colour map per style. */
const FACADES = ["concrete_tile_facade", "concrete_wall_005", "brick_4"];
const KEY_DIR = new THREE.Vector3(-40, 80, 30).normalize();

const towerVertex = /* glsl */ `
  attribute vec2 aTower; // per-tower seed, lit window fraction
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying vec2 vTower;
  #include <fog_pars_vertex>
  void main() {
    vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
    vWorld = wp.xyz;
    vNormal = normalize(mat3(modelMatrix * instanceMatrix) * normal);
    vTower = vec2(floor(aTower.x * 500.0), aTower.y); // an integer seed survives interpolation exactly
    vec4 mvPosition = viewMatrix * wp;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;

const towerFragment = /* glsl */ `
  uniform sampler2D map;
  uniform vec3 keyDir;
  uniform vec3 keyColor;
  uniform vec3 ambient;
  uniform float time;
  uniform float flash;
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying vec2 vTower;
  #include <fog_pars_fragment>
  // Sine-free hash: stable for the large ids a city produces.
  float hash(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }
  void main() {
    vec3 n = normalize(vNormal);
    bool side = abs(n.y) < 0.5;
    // Façade coordinates in metres: across the face and up.
    vec2 f = side ? vec2(abs(n.x) > 0.5 ? vWorld.z : vWorld.x, vWorld.y) : vWorld.xz;
    vec3 albedo = texture2D(map, f / 9.0).rgb;
    // Lightning lights every face, roofs most.
    vec3 bolt = vec3(0.8, 0.85, 1.0) * 1.5 * flash * (0.6 + 0.4 * max(n.y, 0.0));
    vec3 col = albedo * (ambient + keyColor * max(dot(n, keyDir), 0.0) + bolt);
    if (side && vWorld.y > 4.5) {
      vec2 cell = f / vec2(3.2, 3.6);
      vec2 fw = fwidth(cell);
      float face = floor(n.x + 0.5) + 2.0 * floor(n.z + 0.5); // −2…2, exact per face
      vec2 id = floor(cell) + vec2(floor(vTower.x + 0.5) * 7.0 + face * 131.0, face * 17.0);
      vec2 g = fract(cell);
      // Window rectangles with edges smoothed over a pixel...
      vec2 lo = smoothstep(vec2(0.16, 0.24) - fw, vec2(0.16, 0.24) + fw, g);
      vec2 hi = 1.0 - smoothstep(vec2(0.84, 0.82) - fw, vec2(0.84, 0.82) + fw, g);
      float win = lo.x * lo.y * hi.x * hi.y;
      float lit = step(hash(id), vTower.y);
      float tone = hash(id.yx + 7.0);
      vec3 glow = mix(vec3(1.0, 0.6, 0.28), vec3(0.5, 0.68, 1.0), step(0.72, tone)) * mix(0.3, 0.95, hash(id + 3.0));
      // 0.5 % of windows flicker.
      float flicker = hash(id * 1.7 + 1.0) > 0.995 ? step(0.35, hash(vec2(floor(time * 9.0), hash(id) * 40.0))) : 1.0;
      // ...and, once a window is smaller than a pixel, its average glow instead of shimmer.
      float far = smoothstep(0.3, 0.9, max(fw.x, fw.y));
      win = mix(win, 0.45, far);
      vec3 light = mix(lit * glow * flicker, vTower.y * vec3(0.85, 0.62, 0.42) * 0.62, far);
      col = mix(col, albedo * 0.12, win * 0.7);
      col += win * light;
    } else if (!side) {
      col *= 0.45; // tar roofs
    }
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`;

const lightVertex = /* glsl */ `
  attribute float aSeed;
  uniform float time;
  uniform float scale;
  varying float vOn;
  #include <fog_pars_vertex>
  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vOn = step(0.55, fract(time * 0.45 + aSeed));
    gl_PointSize = scale * 6.0 / max(1.0, -mvPosition.z) * 40.0;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;

const lightFragment = /* glsl */ `
  varying float vOn;
  #include <fog_pars_fragment>
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.1, d) * vOn;
    if (a < 0.01) discard;
    gl_FragColor = vec4(vec3(1.0, 0.12, 0.1) * 2.5, a);
    #include <fog_fragment>
  }`;

const blank = () => {
  const t = new THREE.DataTexture(new Uint8Array([90, 92, 98, 255]), 1, 1);
  t.needsUpdate = true;
  return t;
};

/**
 * The night skyline: every tower in one instanced box mesh per façade
 * style, windows drawn by the shader (each tower lights 25–55 % of them, a
 * warm/cool mix, a few flickering), a parapet round every roof and blinking
 * red aircraft lights on the tallest 5 %.
 */
export default function Skyline({ towers, phone }: { towers: Tower[]; phone: boolean }) {

  const built = useMemo(() => {
    const box = new THREE.BoxGeometry(1, 1, 1);
    box.translate(0, 0.5, 0); // origin at the foot
    const shared = { keyDir: { value: KEY_DIR }, keyColor: { value: new THREE.Color(0.7, 0.76, 1).multiplyScalar(0.35) }, ambient: { value: new THREE.Color(0.06, 0.065, 0.08) }, time: { value: 0 }, flash: { value: 0 } };
    const m4 = new THREE.Matrix4();
    const meshes = FACADES.map((_, style) => {
      const list = towers.filter((t) => t.style === style);
      const geo = box.clone();
      const r = rng(CITY_SEED * 31 + style);
      geo.setAttribute("aTower", new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(() => [r(), 0.25 + 0.3 * r()])), 2));
      const mat = new THREE.ShaderMaterial({
        uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...shared, map: { value: blank() } },
        vertexShader: towerVertex,
        fragmentShader: towerFragment,
        fog: true,
      });
      const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length));
      mesh.count = list.length;
      list.forEach((t, i) => mesh.setMatrixAt(i, m4.compose(new THREE.Vector3(t.x, 0, t.z), new THREE.Quaternion(), new THREE.Vector3(t.w, t.h, t.d))));
      mesh.frustumCulled = false; // spread across the whole city
      return mesh;
    });

    // Parapets: four thin walls round each roof, one draw call.
    const wall = new THREE.BoxGeometry(1, 1, 1);
    wall.translate(0, 0.5, 0);
    const parapets = new THREE.InstancedMesh(wall, new THREE.MeshStandardMaterial({ color: "#2a2c33", roughness: 0.9 }), towers.length * 4);
    const T = 0.35, H = 1.1;
    let k = 0;
    const put = (x: number, y: number, z: number, w: number, d: number) => parapets.setMatrixAt(k++, m4.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(w, H, d)));
    for (const t of towers) {
      put(t.x, t.h, t.z - t.d / 2 + T / 2, t.w, T);
      put(t.x, t.h, t.z + t.d / 2 - T / 2, t.w, T);
      put(t.x - t.w / 2 + T / 2, t.h, t.z, T, t.d - 2 * T);
      put(t.x + t.w / 2 - T / 2, t.h, t.z, T, t.d - 2 * T);
    }
    parapets.frustumCulled = false;

    // Aircraft warning lights on the tallest 5 %.
    const tall = [...towers].sort((a, b) => b.h - a.h).slice(0, Math.max(1, Math.round(towers.length * 0.05)));
    const pts = new THREE.BufferGeometry();
    pts.setAttribute("position", new THREE.Float32BufferAttribute(tall.flatMap((t: Tower) => [t.x, t.h + 3, t.z]), 3));
    const lr = rng(CITY_SEED + 99);
    pts.setAttribute("aSeed", new THREE.Float32BufferAttribute(tall.map(() => lr()), 1));
    const lights = new THREE.Points(
      pts,
      new THREE.ShaderMaterial({
        uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), time: shared.time, scale: { value: phone ? 0.7 : 1 } },
        vertexShader: lightVertex,
        fragmentShader: lightFragment,
        fog: true,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    lights.frustumCulled = false;
    return { meshes, parapets, lights, shared, box, wall };
  }, [towers, phone]);

  // Façade maps arrive after the first frame; the grey placeholder stands in.
  useEffect(() => {
    let alive = true;
    const loader = new THREE.TextureLoader();
    const loaded: THREE.Texture[] = [];
    FACADES.forEach((id, i) => {
      loader.load(assetUrl(`${id}.diff`, phone), (tex) => {
        if (!alive) return tex.dispose();
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        loaded.push(tex);
        const u = (built.meshes[i].material as THREE.ShaderMaterial).uniforms.map;
        (u.value as THREE.Texture).dispose();
        u.value = tex;
      });
    });
    return () => {
      alive = false;
      loaded.forEach((t) => t.dispose());
    };
  }, [built, phone]);

  useEffect(
    () => () => {
      for (const m of built.meshes) {
        m.geometry.dispose();
        const mat = m.material as THREE.ShaderMaterial;
        (mat.uniforms.map.value as THREE.Texture).dispose();
        mat.dispose();
        m.dispose();
      }
      built.parapets.geometry.dispose();
      (built.parapets.material as THREE.Material).dispose();
      built.parapets.dispose();
      built.lights.geometry.dispose();
      (built.lights.material as THREE.Material).dispose();
      built.box.dispose();
      built.wall.dispose();
    },
    [built],
  );

  useFrame(({ clock }) => {
    built.shared.time.value = clock.elapsedTime;
    built.shared.flash.value = world.flash;
    const tint = world.scene?.weather.tint;
    if (tint) built.shared.keyColor.value.setRGB(tint[0], tint[1], tint[2]).multiplyScalar(0.35);
  });

  return (
    <group name="skyline">
      {built.meshes.map((m, i) => (
        <primitive key={i} object={m} />
      ))}
      <primitive object={built.parapets} />
      <primitive object={built.lights} />
    </group>
  );
}
