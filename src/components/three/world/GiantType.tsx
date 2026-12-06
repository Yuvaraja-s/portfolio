import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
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
type Props = {
  size?: number;
  maxOpacity?: number;
  /** Shrink each word to fit the viewport width (used on phones). */
  fit?: boolean;
};

export default function GiantType({ size = 4.6, maxOpacity = 0.7, fit = false }: Props) {
  const group = useRef<THREE.Group>(null);
  const aspect = useThree((s) => s.size.width / Math.max(1, s.size.height));
  const fov = useThree((s) => (s.camera as THREE.PerspectiveCamera).fov ?? 55);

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
        geometry.computeBoundingBox();

        const face = new THREE.MeshStandardMaterial({
          color: "#080b15",
          emissive: s.edge,
          emissiveIntensity: 0.12,
          metalness: 1,
          roughness: 0.25,
          envMapIntensity: 0.9,
          transparent: true,
        });
        const side = new THREE.MeshStandardMaterial({
          color: s.edge,
          emissive: s.edge,
          emissiveIntensity: 0.7,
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

        // On narrow screens, scale the word so it spans ~92% of the visible width.
        let fitScale = 1;
        if (fit && geometry.boundingBox) {
          const width = geometry.boundingBox.max.x - geometry.boundingBox.min.x;
          const dist = at.distanceTo(pos);
          const visible = 2 * dist * Math.tan(THREE.MathUtils.degToRad(fov / 2)) * aspect;
          fitScale = Math.min(1, (visible * 0.92) / width);
        }

        return { geometry, materials: [face, side], position: at, quaternion: matrixTarget.quaternion.clone(), index: i, fitScale };
      }),
    [size, fit, aspect, fov]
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
      // A little fainter once you have settled in to read the section.
      const o = fade * maxOpacity * (1 - 0.4 * world.reading);
      face.opacity = o;
      side.opacity = o;
      side.emissiveIntensity = 0.35 + fade * 0.6;
      child.scale.setScalar((0.92 + fade * 0.08) * words[i].fitScale);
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
