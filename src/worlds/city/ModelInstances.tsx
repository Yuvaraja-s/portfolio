import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useCityModel } from "./useCityModel";

const m4 = new THREE.Matrix4();

/** One instanced mesh per part, each instance at base × part offset. */
export function instance(geo: THREE.BufferGeometry, mat: THREE.Material, bases: THREE.Matrix4[], parts: THREE.Matrix4[]) {
  const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, bases.length * parts.length));
  mesh.count = bases.length * parts.length;
  let i = 0;
  for (const b of bases) for (const p of parts) mesh.setMatrixAt(i++, m4.multiplyMatrices(b, p));
  mesh.frustumCulled = false;
  return mesh;
}

/** Every mesh of a loaded city model, instanced at each base transform; nothing until it loads (or if it fails). */
export function ModelInstances({ model, bases, phone }: { model: string; bases: THREE.Matrix4[]; phone?: boolean }) {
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
