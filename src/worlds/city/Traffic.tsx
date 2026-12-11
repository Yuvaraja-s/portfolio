import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { AVENUES, CITY, type Tower } from "./skyline";
import { HELI_LOOPS, flightLevel, laneT } from "./traffic";

/** Distance from a street's centreline to each direction's lane (m). */
const LANE = 3.2;

const carVertex = /* glsl */ `
  attribute vec4 aLane; // start x, start z, axis (0 along x, 1 along z), length
  attribute vec3 aCar;  // speed (signed), offset, kind (1 head-lights, 0 tail-lights)
  uniform float time;
  varying vec2 vUv;
  varying float vKind;
  varying float vEnds;
  #include <fog_pars_vertex>
  void main() {
    float L = aLane.w;
    float s = mod(aCar.y + aCar.x * time, L); // laneT
    float dir = sign(aCar.x);
    vec3 along = aLane.z < 0.5 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 0.0, 1.0);
    vec3 across = aLane.z < 0.5 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0);
    float len = 1.2 + abs(aCar.x) * 0.3; // motion-stretched by speed
    // position.x across the car (−0.5…0.5), position.y from the streak's tail (0) to the lamps (1).
    vec3 p = vec3(aLane.x, 0.7, aLane.y) + along * (s + dir * (position.y - 1.0) * len) + across * position.x * 1.7;
    vUv = vec2(position.x + 0.5, position.y);
    vKind = aCar.z;
    vEnds = smoothstep(0.0, 25.0, s) * (1.0 - smoothstep(L - 25.0, L, s));
    vec4 mvPosition = viewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;
const carFragment = /* glsl */ `
  varying vec2 vUv;
  varying float vKind;
  varying float vEnds;
  #include <fog_pars_fragment>
  void main() {
    // Two lamps across the car, brightest at the lamps and trailing off behind.
    float lamps = exp(-pow((vUv.x - 0.22) / 0.1, 2.0)) + exp(-pow((vUv.x - 0.78) / 0.1, 2.0));
    float trail = pow(vUv.y, 2.2);
    vec3 c = mix(vec3(1.0, 0.07, 0.04) * 1.5, vec3(1.0, 0.9, 0.75) * 1.7, vKind) * lamps * trail * vEnds;
    #ifdef FOG_EXP2
      c *= exp(-fogDensity * fogDensity * vFogDepth * vFogDepth); // additive: fade to nothing, not to the fog colour
    #endif
    gl_FragColor = vec4(c, 1.0);
  }`;

const coneVertex = /* glsl */ `
  varying float vAlong;
  varying vec3 vN;
  varying vec3 vView;
  void main() {
    vAlong = uv.y; // 1 at the lamp, 0 at the far end
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vN = normalize(mat3(modelMatrix) * normal);
    vView = normalize(cameraPosition - wp.xyz);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }`;
const coneFragment = /* glsl */ `
  uniform float strength;
  varying float vAlong;
  varying vec3 vN;
  varying vec3 vView;
  void main() {
    float edge = pow(abs(dot(normalize(vN), normalize(vView))), 1.5); // soft at the silhouette
    float a = strength * edge * pow(vAlong, 1.6);
    gl_FragColor = vec4(vec3(0.85, 0.9, 1.0) * a, 1.0);
  }`;

function buildCars(perLane: number) {
  const lanes: number[] = [], cars: number[] = [];
  const rnd = mulberry(91);
  for (const a of AVENUES) {
    const c = (a.x ?? a.z)!;
    const L = 2 * Math.sqrt(CITY.radius * CITY.radius - c * c);
    for (const dir of [1, -1]) {
      const off = c + dir * LANE;
      // Runs along z when the street is x = const.
      const start = a.x !== undefined ? [off, -L / 2, 1] : [-L / 2, off, 0];
      for (let i = 0; i < perLane; i++) {
        lanes.push(start[0], start[1], start[2], L);
        cars.push(dir * (9 + rnd() * 9), rnd() * L, dir > 0 ? 1 : 0);
      }
    }
  }
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  geo.setAttribute("aLane", new THREE.InstancedBufferAttribute(new Float32Array(lanes), 4));
  geo.setAttribute("aCar", new THREE.InstancedBufferAttribute(new Float32Array(cars), 3));
  geo.instanceCount = cars.length / 3;
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), time: { value: 0 } },
    vertexShader: carVertex,
    fragmentShader: carFragment,
    fog: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  return mesh;
}

/** A dark helicopter: fuselage, tail, skids, rotor disc, two beacons and (optionally) a searchlight. */
function buildHeli(searchlight: boolean) {
  const g = new THREE.Group();
  const body = new THREE.MeshStandardMaterial({ color: "#16181d", roughness: 0.45, metalness: 0.5 });
  const fuselage = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), body);
  fuselage.scale.set(1.3, 1.2, 3);
  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.4, 6, 8), body);
  boom.rotation.x = Math.PI / 2;
  boom.position.set(0, 0.35, -4.6);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.6, 1), body);
  fin.position.set(0, 1, -7.4);
  const skids = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.1, 4), body);
  skids.position.y = -1.5;
  const rotor = new THREE.Mesh(
    new THREE.CircleGeometry(5.6, 32),
    new THREE.MeshBasicMaterial({ color: "#0b0c0f", transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide }),
  );
  rotor.rotation.x = -Math.PI / 2;
  rotor.position.y = 1.35;
  const blade = new THREE.Mesh(new THREE.BoxGeometry(11, 0.06, 0.3), body);
  blade.position.y = 1.4;
  g.add(fuselage, boom, fin, skids, rotor, blade);

  const beacons = new THREE.Points(
    new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([0, 1.9, -7.8, 0, -1.3, 0.4], 3)),
    new THREE.PointsMaterial({ size: 5, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  beacons.geometry.setAttribute("color", new THREE.Float32BufferAttribute([1, 0.1, 0.08, 1, 1, 1], 3));
  g.add(beacons);

  let cone: THREE.Mesh | null = null;
  if (searchlight) {
    // Open cone, 160 m long, apex at the nose; uv.y = 1 at the apex.
    const geo = new THREE.ConeGeometry(18, 160, 24, 1, true);
    geo.translate(0, -80, 0);
    cone = new THREE.Mesh(
      geo,
      new THREE.ShaderMaterial({
        uniforms: { strength: { value: 0.3 } },
        vertexShader: coneVertex,
        fragmentShader: coneFragment,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    );
    cone.position.set(0, -1, 2.2);
    g.add(cone);
  }
  return { g, blade, beacons, cone };
}

/** Deterministic 0..1 stream. */
function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Light streaks along both directions of every avenue (head-lights one way,
 * tail-lights the other, stretched by speed, animated on the GPU in one draw)
 * and two helicopters on slow loops above the skyline, one with a searchlight.
 */
export default function Traffic({ towers, phone }: { towers: Tower[]; phone: boolean }) {
  const built = useMemo(() => {
    const cars = buildCars(phone ? 12 : 24);
    const helis = HELI_LOOPS.map((loop) => ({ loop, y: flightLevel(towers, loop), ...buildHeli(loop.searchlight) }));
    return { cars, helis };
  }, [towers, phone]);

  useEffect(
    () => () => {
      const seen = new Set<unknown>();
      const free = (o: THREE.Object3D) =>
        o.traverse((m) => {
          const mesh = m as THREE.Mesh;
          for (const r of [mesh.geometry, ...(Array.isArray(mesh.material) ? mesh.material : [mesh.material])])
            if (r && !seen.has(r)) (seen.add(r), (r as { dispose?: () => void }).dispose?.());
        });
      free(built.cars);
      for (const h of built.helis) free(h.g);
    },
    [built],
  );

  const tangent = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    (built.cars.material as THREE.ShaderMaterial).uniforms.time.value = t;
    for (const h of built.helis) {
      const { loop } = h;
      const a = laneT(t, loop.speed, 2 * Math.PI * loop.r, loop.offset) / loop.r;
      const dir = Math.sign(loop.speed);
      h.g.position.set(loop.cx + Math.cos(a) * loop.r, h.y + Math.sin(t * 0.4 + loop.offset) * 2, loop.cz + Math.sin(a) * loop.r);
      tangent.set(-Math.sin(a) * dir, 0, Math.cos(a) * dir);
      h.g.rotation.set(0.06, Math.atan2(tangent.x, tangent.z), dir * 0.18, "YXZ"); // nose down a touch, banked into the turn
      h.blade.rotation.y = t * 28;
      // Red anti-collision beacon on the tail, a white double strobe under the belly.
      const col = h.beacons.geometry.getAttribute("color") as THREE.BufferAttribute;
      const red = (t * 1.1 + loop.offset) % 1 < 0.12 ? 1 : 0.05;
      const ph = (t * 0.8 + loop.offset * 0.37) % 1;
      const white = ph < 0.05 || (ph > 0.12 && ph < 0.17) ? 1 : 0;
      col.setXYZ(0, red, red * 0.1, red * 0.08);
      col.setXYZ(1, white, white, white);
      col.needsUpdate = true;
      if (h.cone) {
        // Sweep the beam ahead and to the side of the flight path.
        h.cone.rotation.set(0.5 + Math.sin(t * 0.27) * 0.25, 0, Math.sin(t * 0.19) * 0.45);
      }
    }
  });

  return (
    <group name="traffic">
      <primitive object={built.cars} />
      {built.helis.map((h, i) => (
        <primitive key={i} object={h.g} />
      ))}
    </group>
  );
}
