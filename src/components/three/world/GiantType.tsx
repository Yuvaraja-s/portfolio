import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { FontLoader } from "three/examples/jsm/loaders/FontLoader.js";
import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";
// Bangers, the site's comic display face, converted to a three.js typeface.
import fontData from "../../../assets/fonts/bangers.typeface.json";
import { world } from "../../../lib/world";
import { stations } from "./stations";

/** Share of the screen width a word may fill on phones. */
const FIT = 0.84;
/** The hero word may be at most this many times as tall as the name block on phones. */
const NAME_FILL = 1.1;
const tmp = new THREE.Vector3();

/**
 * On phones the hero word sits right behind the name (first name and
 * surname), clear of the tagline below. Returns the name block in screen
 * units (-1 bottom, 1 top), or null before the hero exists.
 */
function measureName(): { center: number; height: number } | null {
  const name = document.querySelector('[data-tour="hero-name"]');
  if (!name) return null;
  const r = name.getBoundingClientRect();
  // Page position, so it is right even if measured after a scroll.
  const top = r.top + window.scrollY;
  const bottom = r.bottom + window.scrollY;
  const h = window.innerHeight;
  if (bottom - top < 12) return null;
  return { center: 1 - (top + bottom) / h, height: (2 * (bottom - top)) / h };
}

const font = new FontLoader().parse(fontData as unknown as Parameters<FontLoader["parse"]>[0]);

/**
 * Massive extruded words, one parked behind each section, glowing in the
 * theme's gold, champagne or bronze.
 */
type Props = {
  size?: number;
  maxOpacity?: number;
  /** Shrink each word to fit the viewport width (used on phones). */
  fit?: boolean;
};

export default function GiantType({ size = 4.6, maxOpacity = 0.7, fit = false }: Props) {
  const group = useRef<THREE.Group>(null);
  const nameBox = useRef<ReturnType<typeof measureName>>(null);

  // Measure once the hero has laid out (fonts and the intro move it) and on resize.
  useEffect(() => {
    if (!fit) return;
    const update = () => (nameBox.current = measureName());
    update();
    const timers = [400, 1500, 4000].map((ms) => window.setTimeout(update, ms));
    window.addEventListener("resize", update);
    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener("resize", update);
    };
  }, [fit]);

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

        // Comic look: a flat face in the station's theme colour and a dark
        // extrusion, like the extruded headings on the page.
        const face = new THREE.MeshStandardMaterial({
          color: s.edge,
          emissive: s.edge,
          emissiveIntensity: 0.85,
          metalness: 0.1,
          roughness: 0.6,
          envMapIntensity: 0.3,
          transparent: true,
        });
        const side = new THREE.MeshStandardMaterial({
          color: new THREE.Color(s.edge).multiplyScalar(0.28),
          emissive: new THREE.Color(s.edge).multiplyScalar(0.18),
          metalness: 0.2,
          roughness: 0.5,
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

        const box = geometry.boundingBox!;
        const width = box.max.x - box.min.x;
        const height = box.max.y - box.min.y;
        return { geometry, materials: [face, side], position: at, quaternion: matrixTarget.quaternion.clone(), index: i, width, height };
      }),
    [size]
  );

  // Depth pre-pass: an invisible copy of each word writes depth first, so the
  // faded, see-through letters only ever show their front-most surface, not
  // their own inner walls and back edges through the face.
  const depthOnly = useMemo(
    () => new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: true, transparent: true }),
    []
  );
  useEffect(() => () => depthOnly.dispose(), [depthOnly]);

  // Free the GPU copies when the words are rebuilt or removed.
  useEffect(
    () => () =>
      words.forEach((w) => {
        w.geometry.dispose();
        w.materials.forEach((m) => m.dispose());
      }),
    [words]
  );

  useFrame((state) => {
    const g = group.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    const cam = state.camera as THREE.PerspectiveCamera;
    // Visible width per unit of distance, from the live lens: the camera
    // breathes, dollies and arcs, so a fixed estimate let words overflow.
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const widthPerDist = 2 * tanHalf * cam.aspect;
    g.children.forEach((child, i) => {
      const base = words[i].position;
      child.position.y = base.y + Math.sin(t * 0.4 + i) * 0.25;
      // On narrow screens, keep the whole word on screen with a margin.
      let fitScale = fit
        ? Math.min(1, (cam.position.distanceTo(child.position) * widthPerDist * FIT) / words[i].width)
        : 1;
      const band = i === 0 && fit ? nameBox.current : null;
      if (band) {
        // Move the word behind the name. The camera may look up or down, so
        // a few refining steps land it on target rather than one guess.
        cam.updateMatrixWorld();
        for (let k = 0; k < 3; k++) {
          const ndcY = tmp.copy(child.position).project(cam).y;
          child.position.y += (band.center - ndcY) * cam.position.distanceTo(child.position) * tanHalf;
        }
        // And never taller than the name, so it can't reach the tagline.
        const unitsTall = cam.position.distanceTo(child.position) * tanHalf * band.height * NAME_FILL;
        fitScale = Math.min(fitScale, unitsTall / words[i].height);
      }
      // Each word only exists around its own section, so the camera never
      // flies through a neighbour's letters.
      const d = Math.abs(world.station - i);
      const near = THREE.MathUtils.clamp(1 - d / 0.7, 0, 1);
      const fade = near * near * (3 - 2 * near);
      child.visible = fade > 0.01;
      const [face, side] = (child.children[1] as THREE.Mesh).material as THREE.MeshStandardMaterial[];
      // A little fainter once you have settled in to read the section.
      // The hero word sits behind the name; keep it faint so the name reads.
      const heroDim = i === 0 ? (band ? 0.24 : 0.12) : 1;
      const o = fade * maxOpacity * heroDim * (1 - 0.2 * world.reading);
      face.opacity = o;
      side.opacity = o;
      side.emissiveIntensity = 0.45 + fade * 0.6;
      child.scale.setScalar((0.92 + fade * 0.08) * fitScale);
    });
  });

  return (
    <group ref={group}>
      {words.map((w) => (
        <group key={w.index} position={w.position} quaternion={w.quaternion}>
          <mesh geometry={w.geometry} material={depthOnly} renderOrder={1} />
          <mesh geometry={w.geometry} material={w.materials} renderOrder={2} />
        </group>
      ))}
    </group>
  );
}
