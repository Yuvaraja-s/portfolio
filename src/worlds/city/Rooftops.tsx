import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { assetUrl } from "./assets";
import { ROOF_SIZE, ROOF_Y } from "./choreography";
import { useCityEnv } from "./env";
import { cityRoofProps, type PropKind, type RoofProp } from "./rooftops";
import { HERO_ROOF, type Tower } from "./skyline";
import { useCityModel } from "./useCityModel";

type Placed = { roof: Tower; prop: RoofProp };
const m4 = new THREE.Matrix4();
const v3 = new THREE.Vector3();
const q = new THREE.Quaternion();
const yAxis = new THREE.Vector3(0, 1, 0);

/** A prop's base transform: on its roof, turned and scaled. */
const baseOf = ({ roof, prop }: Placed) =>
  new THREE.Matrix4().compose(v3.set(prop.x, roof.h, prop.z).clone(), q.setFromAxisAngle(yAxis, prop.rot).clone(), new THREE.Vector3(prop.s, prop.s, prop.s));

/** One instanced mesh per part, each instance at base × part offset. */
function instance(geo: THREE.BufferGeometry, mat: THREE.Material, bases: THREE.Matrix4[], parts: THREE.Matrix4[]) {
  const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, bases.length * parts.length));
  mesh.count = bases.length * parts.length;
  let i = 0;
  for (const b of bases) for (const p of parts) mesh.setMatrixAt(i++, m4.multiplyMatrices(b, p));
  mesh.frustumCulled = false;
  return mesh;
}
const at = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));

/** Every mesh of a loaded model, instanced at each base transform; nothing until it loads (or if it fails). */
function ModelInstances({ model, bases, phone }: { model: string; bases: THREE.Matrix4[]; phone?: boolean }) {
  const group = useCityModel(model, phone);
  const meshes = useMemo(() => {
    if (!group || !bases.length) return [];
    const out: THREE.InstancedMesh[] = [];
    group.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      out.push(instance(m.geometry, m.material as THREE.Material, bases, [m.matrixWorld]));
    });
    return out;
  }, [group, bases]);
  useEffect(() => () => meshes.forEach((m) => m.dispose()), [meshes]);
  return (
    <>
      {meshes.map((m, i) => (
        <primitive key={i} object={m} />
      ))}
    </>
  );
}

function useTexture(key: string, phone: boolean, setup: (t: THREE.Texture) => void, onLoad: (t: THREE.Texture) => void) {
  useEffect(() => {
    let alive = true;
    let tex: THREE.Texture | null = null;
    new THREE.TextureLoader().load(assetUrl(key, phone), (t) => {
      if (!alive) return t.dispose();
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      setup(t);
      tex = t;
      onLoad(t);
    });
    return () => {
      alive = false;
      tex?.dispose();
    };
    // Loaded once per material set.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, phone]);
}

/**
 * Roofs: the hero's own (wet bitumen, a red neon strip under the parapet,
 * fire escapes down its front) and, on tiers with props, the nearest roofs'
 * water tanks, antennas, air-con units, ducts, lamps and fences. Code-built
 * pieces always draw; the downloaded models join when (and if) they load.
 */
export default function Rooftops({ towers, phone, props }: { towers: Tower[]; phone: boolean; props: boolean }) {
  const placed = useMemo(() => cityRoofProps(towers, props ? 40 : 1), [towers, props]);
  const env = useCityEnv(phone);

  const byKind = useMemo(() => {
    const out: Record<PropKind, THREE.Matrix4[]> = { tank: [], antenna: [], aircon: [], duct: [], lamp: [], fence: [] };
    for (const p of placed) out[p.prop.kind].push(baseOf(p));
    return out;
  }, [placed]);

  const built = useMemo(() => {
    const iron = new THREE.MeshStandardMaterial({ color: "#8d9096", roughness: 0.6, metalness: 0.5 });
    const steel = new THREE.MeshStandardMaterial({ color: "#2b2e35", roughness: 0.5, metalness: 0.7 });
    const glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.78, 0.5).multiplyScalar(3), toneMapped: false });
    const red = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.06, 0.1).multiplyScalar(4), toneMapped: false });
    const geos = {
      barrel: new THREE.CylinderGeometry(2, 2, 3.2, 24),
      cone: new THREE.ConeGeometry(2.15, 1, 24),
      leg: new THREE.BoxGeometry(0.18, 3, 0.18),
      mast: new THREE.CylinderGeometry(0.06, 0.1, 9, 6),
      dish: new THREE.SphereGeometry(0.6, 14, 6, 0, Math.PI * 2, 0, 0.7),
      tip: new THREE.SphereGeometry(0.12, 8, 6),
      pole: new THREE.CylinderGeometry(0.06, 0.08, 3, 6),
      bulb: new THREE.BoxGeometry(0.35, 0.08, 0.2),
      neon: new THREE.BoxGeometry(1, 1, 1),
      roof: new THREE.PlaneGeometry(ROOF_SIZE - 0.7, ROOF_SIZE - 0.7),
    };
    const legs = [-1, 1].flatMap((sx) => [-1, 1].map((sz) => at(sx * 1.35, 1.5, sz * 1.35)));
    const meshes = [
      instance(geos.barrel, iron, byKind.tank, [at(0, 4.6, 0)]),
      instance(geos.cone, iron, byKind.tank, [at(0, 6.7, 0)]),
      instance(geos.leg, steel, byKind.tank, legs),
      instance(geos.mast, steel, byKind.antenna, [at(0, 4.5, 0)]),
      instance(geos.dish, steel, byKind.antenna, [at(0.35, 6.2, 0, 0, 0, -Math.PI / 2), at(-0.3, 4.6, 0.2, 0, Math.PI * 0.7, -Math.PI / 2)]),
      instance(geos.tip, red, byKind.antenna, [at(0, 9.05, 0)]),
      instance(geos.pole, steel, byKind.lamp, [at(0, 1.5, 0)]),
      instance(geos.bulb, glow, byKind.lamp, [at(0, 2.86, 0.12)]),
    ];

    // Red neon just under the hero's parapet, all the way round.
    const half = ROOF_SIZE / 2 + 0.06, y = ROOF_Y - 0.55;
    const neon = new THREE.InstancedMesh(geos.neon, red, 4);
    [
      [0, half, ROOF_SIZE + 0.12, 0.12],
      [0, -half, ROOF_SIZE + 0.12, 0.12],
      [half, 0, 0.12, ROOF_SIZE + 0.12],
      [-half, 0, 0.12, ROOF_SIZE + 0.12],
    ].forEach(([x, z, w, d], i) => neon.setMatrixAt(i, m4.compose(v3.set(HERO_ROOF.x + x, y, HERO_ROOF.z + z), q.identity(), new THREE.Vector3(w, 0.12, d))));
    neon.frustumCulled = false;

    // The hero's wet roof.
    const tar = new THREE.MeshStandardMaterial({ color: "#3a3c42", roughness: 0.3, metalness: 0, envMapIntensity: 0.5 });
    const roof = new THREE.Mesh(geos.roof, tar);
    roof.rotation.x = -Math.PI / 2;
    roof.position.set(HERO_ROOF.x, ROOF_Y + 0.01, HERO_ROOF.z);

    return { meshes, neon, roof, tar, iron, mats: [iron, steel, glow, red, tar], geos };
  }, [byKind]);

  useTexture("corrugated_iron.diff", phone, (t) => {
    t.repeat.set(5, 1);
    t.colorSpace = THREE.SRGBColorSpace;
  }, (t) => {
    built.iron.map = t;
    built.iron.color.set("#a4a8b0");
    built.iron.needsUpdate = true;
  });
  useTexture("bitumen.diff", phone, (t) => {
    t.repeat.set(6, 6);
    t.colorSpace = THREE.SRGBColorSpace;
  }, (t) => {
    built.tar.map = t;
    built.tar.color.set("#55575e");
    built.tar.needsUpdate = true;
  });
  useTexture("bitumen.nor", phone, (t) => t.repeat.set(6, 6), (t) => {
    built.tar.normalMap = t;
    built.tar.needsUpdate = true;
  });
  useEffect(() => {
    built.tar.envMap = env;
    built.tar.needsUpdate = true;
  }, [built, env]);

  useEffect(
    () => () => {
      built.meshes.forEach((m) => m.dispose());
      built.neon.dispose();
      built.mats.forEach((m) => m.dispose());
      Object.values(built.geos).forEach((g) => g.dispose());
    },
    [built],
  );

  // Fire escapes down the hero tower's front, beside the wall the hero crawls down (x = 0).
  const escapes = useMemo(() => (props ? [22, 29, 36, 43, 50].map((y) => at(7.5, y, ROOF_SIZE / 2 + 0.75)) : []), [props]);
  const lampHeads = useMemo(() => byKind.lamp.map((b) => b.clone().multiply(at(0, 3.0, 0.1))), [byKind]);

  return (
    <group name="rooftops">
      {built.meshes.map((m, i) => (
        <primitive key={i} object={m} />
      ))}
      <primitive object={built.neon} />
      <primitive object={built.roof} />
      {props && (
        <>
          <ModelInstances model="aircon" bases={byKind.aircon} />
          <ModelInstances model="airduct" bases={byKind.duct} />
          <ModelInstances model="fence" bases={byKind.fence} />
          <ModelInstances model="securityLight" bases={lampHeads} />
          <ModelInstances model="fireEscape" bases={escapes} />
        </>
      )}
    </group>
  );
}
