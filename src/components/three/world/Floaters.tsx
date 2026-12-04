import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { world } from "../../../lib/world";

const COLORS = ["#e4123a", "#1f6fff", "#4de3ff", "#a35bff", "#f4f1e8"];

/** Tiny deterministic PRNG so the layout is identical on every visit. */
function mulberry32(seed: number) {
  return () => {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Item = {
  geo: number;
  mat: number;
  pos: THREE.Vector3;
  scale: number;
  spin: THREE.Vector3;
  phase: number;
};

/**
 * Glossy and wireframe polyhedra floating beside the camera path. They bob,
 * spin, and lean toward the pointer, which sells the depth as you fly past.
 */
export default function Floaters({ count }: { count: number }) {
  const group = useRef<THREE.Group>(null);

  const geometries = useMemo(
    () => [
      new THREE.IcosahedronGeometry(1, 0),
      new THREE.OctahedronGeometry(1, 0),
      new THREE.TorusGeometry(0.8, 0.28, 16, 48),
      new THREE.TorusKnotGeometry(0.7, 0.22, 96, 12),
      new THREE.DodecahedronGeometry(1, 0),
      new THREE.TetrahedronGeometry(1.1, 0),
    ],
    []
  );

  const materials = useMemo(() => {
    const solid = COLORS.map(
      (c) =>
        new THREE.MeshStandardMaterial({
          color: c,
          metalness: 0.85,
          roughness: 0.18,
          emissive: c,
          emissiveIntensity: 0.12,
          flatShading: true,
        })
    );
    const wire = COLORS.map(
      (c) => new THREE.MeshBasicMaterial({ color: c, wireframe: true, transparent: true, opacity: 0.55 })
    );
    return [...solid, ...wire];
  }, []);

  const items = useMemo<Item[]>(() => {
    const rand = mulberry32(7);
    return Array.from({ length: count }, (_, i) => {
      const side = i % 2 === 0 ? 1 : -1;
      return {
        geo: Math.floor(rand() * geometries.length),
        mat: Math.floor(rand() * materials.length),
        pos: new THREE.Vector3(side * (5 + rand() * 11), (rand() - 0.5) * 14, 4 - (i / count) * 205 - rand() * 4),
        scale: 0.35 + rand() * 0.9,
        spin: new THREE.Vector3(rand() * 0.5, rand() * 0.5, rand() * 0.3),
        phase: rand() * Math.PI * 2,
      };
    });
  }, [count, geometries.length, materials.length]);

  useFrame((state, delta) => {
    const g = group.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    g.children.forEach((child, i) => {
      const it = items[i];
      child.rotation.x += delta * it.spin.x + world.pointer.y * delta * 0.15;
      child.rotation.y += delta * it.spin.y + world.pointer.x * delta * 0.15;
      child.rotation.z += delta * it.spin.z;
      child.position.y = it.pos.y + Math.sin(t * 0.5 + it.phase) * 0.5;
    });
  });

  return (
    <group ref={group}>
      {items.map((it, i) => (
        <mesh
          key={i}
          geometry={geometries[it.geo]}
          material={materials[it.mat]}
          position={it.pos}
          scale={it.scale}
        />
      ))}
    </group>
  );
}
