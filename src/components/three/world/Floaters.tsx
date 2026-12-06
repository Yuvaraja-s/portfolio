import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { world } from "../../../lib/world";
import { audio } from "../../../lib/audio";

/** Page elements that keep their own clicks; the floaters only take empty space. */
const INTERACTIVE = "a, button, input, select, textarea, label, [role=button], [role=dialog], [data-tour], .glass, .glow-card, .tilt-host";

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
  /** Displacement from home (thrown / dragged), its velocity, and extra spin. */
  offset: THREE.Vector3;
  vel: THREE.Vector3;
  kick: THREE.Vector3;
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
        offset: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        kick: new THREE.Vector3(),
      };
    });
  }, [count, geometries.length, materials.length]);

  const camera = useThree((st) => st.camera);
  const drag = useRef<{ index: number; plane: THREE.Plane; grabOffset: THREE.Vector3; last: THREE.Vector3; vel: THREE.Vector3 } | null>(null);

  // Grab, drag and throw the shapes; click empty space to send a shockwave.
  useEffect(() => {
    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const hit = new THREE.Vector3();
    const html = document.documentElement;

    const free = (e: PointerEvent) =>
      e.pointerType === "mouse" &&
      !html.classList.contains("touring") &&
      !html.classList.contains("booting") &&
      !(e.target as HTMLElement | null)?.closest?.(INTERACTIVE);

    const cast = (e: PointerEvent) => {
      ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const g = group.current;
      return g ? ray.intersectObjects(g.children, false)[0] : undefined;
    };

    const onMove = (e: PointerEvent) => {
      const d = drag.current;
      if (d) {
        ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
        ray.setFromCamera(ndc, camera);
        if (ray.ray.intersectPlane(d.plane, hit)) {
          const it = items[d.index];
          const target = hit.clone().add(d.grabOffset);
          const home = it.pos;
          d.vel.copy(target).sub(d.last);
          d.last.copy(target);
          it.offset.set(target.x - home.x, target.y - home.y, target.z - home.z);
          it.vel.set(0, 0, 0);
        }
        return;
      }
      const over = free(e) && !!cast(e);
      html.classList.toggle("can-grab", over);
    };

    const onDown = (e: PointerEvent) => {
      if (!free(e) || e.button !== 0) return;
      const h = cast(e);
      const g = group.current;
      if (h && g) {
        const index = g.children.indexOf(h.object);
        if (index < 0) return;
        e.preventDefault();
        const normal = new THREE.Vector3();
        camera.getWorldDirection(normal);
        const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(normal, h.object.position);
        drag.current = {
          index,
          plane,
          grabOffset: h.object.position.clone().sub(h.point),
          last: h.object.position.clone(),
          vel: new THREE.Vector3(),
        };
        items[index].kick.set(Math.random() - 0.5, Math.random() - 0.5, 0).multiplyScalar(6);
        html.classList.add("grabbing");
        audio.blip();
        return;
      }
      // Empty space: shockwave along the click ray pushes nearby shapes away.
      ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
      world.shock = { x: ndc.x, y: ndc.y, at: performance.now() };
      ray.setFromCamera(ndc, camera);
      const p = new THREE.Vector3();
      items.forEach((it) => {
        const world = it.pos.clone().add(it.offset);
        ray.ray.closestPointToPoint(world, p);
        const away = world.clone().sub(p);
        const dist = away.length();
        if (dist < 9 && p.distanceTo(camera.position) < 45) {
          it.vel.add(away.normalize().multiplyScalar((9 - dist) * 0.9));
          it.kick.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(8);
        }
      });
      audio.whoosh();
    };

    const onUp = () => {
      const d = drag.current;
      if (!d) return;
      items[d.index].vel.copy(d.vel).multiplyScalar(40); // throw
      drag.current = null;
      html.classList.remove("grabbing");
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      html.classList.remove("can-grab", "grabbing");
    };
  }, [camera, items]);

  useFrame((state, rawDelta) => {
    const g = group.current;
    if (!g) return;
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const held = drag.current?.index ?? -1;
    g.children.forEach((child, i) => {
      const it = items[i];
      if (i !== held) {
        // Thrown shapes coast, then a soft spring brings them home.
        it.vel.addScaledVector(it.offset, -1.2 * delta);
        it.vel.multiplyScalar(Math.exp(-1.6 * delta));
        it.offset.addScaledVector(it.vel, delta);
      }
      it.kick.multiplyScalar(Math.exp(-1.5 * delta));
      child.rotation.x += delta * (it.spin.x + it.kick.x) + world.pointer.y * delta * 0.15;
      child.rotation.y += delta * (it.spin.y + it.kick.y) + world.pointer.x * delta * 0.15;
      child.rotation.z += delta * (it.spin.z + it.kick.z);
      child.position.set(
        it.pos.x + it.offset.x,
        it.pos.y + Math.sin(t * 0.5 + it.phase) * 0.5 + it.offset.y,
        it.pos.z + it.offset.z
      );
      const s = it.scale * (i === held ? 1.25 : 1);
      child.scale.setScalar(child.scale.x + (s - child.scale.x) * 0.2);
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
