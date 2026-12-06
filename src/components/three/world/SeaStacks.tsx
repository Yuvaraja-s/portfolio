import { useMemo } from "react";
import * as THREE from "three";
import { HAZE_GLSL, HORIZON, MOON_COLOR, MOON_DIR, WATER_Y } from "./seaTheme";

function hash(x: number, y: number) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

type Stack = { x: number; z: number; h: number; r: number; lean: number; seed: number };

/** Big rocks along both sides of the flight path, plus one far landmark ahead. */
function layout(): Stack[] {
  const out: Stack[] = [];
  let i = 0;
  for (let z = 4; z > -236; z -= 24, i++) {
    const side = i % 2 === 0 ? -1 : 1;
    out.push({
      x: side * (36 + hash(i, 1) * 18),
      z: z - hash(i, 2) * 10,
      h: 20 + hash(i, 3) * 22,
      r: 6 + hash(i, 4) * 4,
      lean: side * (0.12 + hash(i, 5) * 0.18),
      seed: i + 1,
    });
  }
  // The landmark: a huge slab on the horizon, like the rock in the picture.
  out.push({ x: 44, z: -95, h: 52, r: 14, lean: -0.22, seed: 99 });
  return out;
}

/**
 * One jagged sea stack: a slanted, many-faced pyramid with a couple of smaller
 * spires beside it, its points pushed about so no two faces line up.
 */
function stackGeometry(s: Stack) {
  const parts: THREE.BufferGeometry[] = [];
  const spires = [
    { dx: 0, dz: 0, h: s.h, r: s.r },
    { dx: s.r * 0.95, dz: s.r * 0.3, h: s.h * 0.45, r: s.r * 0.45 },
    { dx: -s.r * 0.8, dz: -s.r * 0.4, h: s.h * 0.3, r: s.r * 0.4 },
  ];
  spires.forEach((sp, k) => {
    const g = new THREE.ConeGeometry(sp.r, sp.h, 7, 7, false);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      const t = (y + sp.h / 2) / sp.h; // 0 at the base, 1 at the tip
      const jag = 1 + (hash(i + s.seed * 13, k) - 0.5) * 0.55;
      p.setX(i, p.getX(i) * jag * 1.5 + Math.sin(t * 5 + s.seed) * sp.r * 0.12);
      p.setZ(i, p.getZ(i) * jag * 0.8);
      p.setY(i, y + (hash(i, s.seed + k) - 0.5) * sp.h * 0.06);
    }
    g.translate(sp.dx, sp.h / 2 - 4, sp.dz);
    parts.push(g.toNonIndexed());
    g.dispose();
  });

  // Merge the spires into one geometry.
  const total = parts.reduce((n, g) => n + g.attributes.position.count, 0);
  const pos = new Float32Array(total * 3);
  let o = 0;
  for (const g of parts) {
    pos.set(g.attributes.position.array as Float32Array, o);
    o += g.attributes.position.count * 3;
    g.dispose();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.rotateZ(s.lean);
  geo.rotateY(hash(s.seed, 9) * Math.PI);
  geo.translate(s.x, WATER_Y, s.z);
  geo.computeVertexNormals();
  return geo;
}

const vertex = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

const fragment = /* glsl */ `
  uniform vec3 uMoon;
  uniform vec3 uMoonColor;
  uniform vec3 uHaze;
  uniform float uWater;
  varying vec3 vWorld;
  ${HAZE_GLSL}
  void main() {
    vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
    vec3 v = normalize(cameraPosition - vWorld);
    if (dot(n, v) < 0.0) n = -n;

    // Near-black rock; the faces turned to the moon pick up cold slate light.
    float diff = max(dot(n, uMoon), 0.0);
    vec3 col = vec3(0.018, 0.024, 0.03) + vec3(0.16, 0.2, 0.23) * pow(diff, 1.4);

    // Wet streaks running down the faces.
    float streak = smoothstep(0.82, 1.0, sin(vWorld.x * 2.3 + vWorld.z * 1.7 + sin(vWorld.y * 0.35) * 3.0));
    col += vec3(0.25, 0.3, 0.34) * streak * diff * 0.6;

    // Moon glint on the sharp edges, and a cold rim against the sky.
    vec3 r = reflect(-v, n);
    col += uMoonColor * pow(max(dot(r, uMoon), 0.0), 24.0) * 0.35;
    col += vec3(0.25, 0.33, 0.4) * pow(1.0 - max(dot(n, v), 0.0), 3.0) * 0.18;

    // Spray-damp foot: a little brighter just above the waterline.
    col += vec3(0.08, 0.1, 0.12) * smoothstep(4.0, 0.0, vWorld.y - uWater);

    col = applyHaze(col, uHaze, distance(cameraPosition, vWorld));
    gl_FragColor = vec4(col, 1.0);
  }
`;

/** Jagged black sea stacks rising out of the storm along the flight path. */
export default function SeaStacks() {
  const geometry = useMemo(() => {
    const geos = layout().map(stackGeometry);
    const total = geos.reduce((n, g) => n + g.attributes.position.count, 0);
    const pos = new Float32Array(total * 3);
    let o = 0;
    for (const g of geos) {
      pos.set(g.attributes.position.array as Float32Array, o);
      o += g.attributes.position.count * 3;
      g.dispose();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.computeBoundingSphere();
    return geo;
  }, []);

  const uniforms = useMemo(
    () => ({
      uMoon: { value: MOON_DIR },
      uMoonColor: { value: MOON_COLOR },
      uHaze: { value: HORIZON },
      uWater: { value: WATER_Y },
    }),
    []
  );

  return (
    <mesh geometry={geometry} frustumCulled={false}>
      <shaderMaterial vertexShader={vertex} fragmentShader={fragment} uniforms={uniforms} />
    </mesh>
  );
}
