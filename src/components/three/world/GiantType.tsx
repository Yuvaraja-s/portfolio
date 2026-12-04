import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { FontLoader } from "three/examples/jsm/loaders/FontLoader.js";
import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";
import fontData from "three/examples/fonts/helvetiker_bold.typeface.json";
import { world } from "../../../lib/world";
import { stations } from "./stations";

const font = new FontLoader().parse(fontData as unknown as Parameters<FontLoader["parse"]>[0]);

/**
 * Massive extruded words, one parked behind each section. Faces are dark
 * chrome that picks up the environment; the extruded sides glow in the
 * station's edge colour so the letterforms read as neon outlines in depth.
 */
export default function GiantType({ size = 4.6, maxOpacity = 0.7 }: { size?: number; maxOpacity?: number }) {
  const group = useRef<THREE.Group>(null);

  const words = useMemo(
    () =>
      stations.map((s, i) => {
        const geometry = new TextGeometry(s.word, {
          font,
          size,
          depth: size * 0.28,
          curveSegments: 5,
          bevelEnabled: true,
          bevelThickness: size * 0.04,
          bevelSize: size * 0.025,
          bevelSegments: 2,
        });
        geometry.center();

        const face = new THREE.MeshStandardMaterial({
          color: "#0b0f1a",
          metalness: 1,
          roughness: 0.25,
          envMapIntensity: 0.9,
          transparent: true,
        });
        const side = new THREE.MeshStandardMaterial({
          color: s.edge,
          emissive: s.edge,
          emissiveIntensity: 0.5,
          metalness: 0.4,
          roughness: 0.4,
          transparent: true,
        });

        // Park the word beyond the look-at point, facing back toward the camera.
        const pos = new THREE.Vector3(...s.pos);
        const look = new THREE.Vector3(...s.look);
        const dir = look.clone().sub(pos).normalize();
        const at = look.clone().addScaledVector(dir, 17);
        at.y += 2.2;

        const matrixTarget = new THREE.Object3D();
        matrixTarget.position.copy(at);
        matrixTarget.lookAt(pos);

        return { geometry, materials: [face, side], position: at, quaternion: matrixTarget.quaternion.clone(), index: i };
      }),
    [size]
  );

  useFrame((state) => {
    const g = group.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    g.children.forEach((child, i) => {
      const base = words[i].position;
      child.position.y = base.y + Math.sin(t * 0.4 + i) * 0.25;
      // Each word only exists around its own section, so the camera never
      // flies through a neighbour's letters.
      const d = Math.abs(world.station - i);
      const near = THREE.MathUtils.clamp(1 - d / 0.7, 0, 1);
      const fade = near * near * (3 - 2 * near);
      child.visible = fade > 0.01;
      const [face, side] = (child as THREE.Mesh).material as THREE.MeshStandardMaterial[];
      face.opacity = fade * maxOpacity;
      side.opacity = fade * maxOpacity;
      side.emissiveIntensity = 0.15 + fade * 0.3;
      child.scale.setScalar(0.92 + fade * 0.08);
    });
  });

  return (
    <group ref={group}>
      {words.map((w) => (
        <mesh
          key={w.index}
          geometry={w.geometry}
          material={w.materials}
          position={w.position}
          quaternion={w.quaternion}
        />
      ))}
    </group>
  );
}
