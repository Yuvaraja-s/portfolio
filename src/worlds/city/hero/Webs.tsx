import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { world } from "../../../lib/world";
import { bindWebShooter } from "../../../components/hud/webShooter";
import { SWING_ANCHORS } from "../choreography";
import { WebRope } from "./WebRope";
import { heroLink } from "./link";

type V3 = [number, number, number];

/** Points per web. */
const N = 16;
/** Webs alive at once; a new shot recycles the oldest. */
const MAX = 3;
/** Seconds for a web to reach what it was shot at. */
const FIRE = 0.18;
/** Seconds a web stays before it fades. */
const LIFE = 1.6;
/** Seconds of the fade (the wrist lets go as it starts). */
const FADE = 0.4;
/** How far a shot into empty sky flies before it falls. */
const REACH = 150;
/** Objects a web can stick to. */
const TARGETS = ["skyline", "rooftops", "streets"];

type Shot = {
  rope: WebRope | null;
  from: THREE.Vector3;
  hit: THREE.Vector3;
  stuck: boolean;
  born: number;
  strip: Strip;
  splat: THREE.LineSegments;
};

/** A camera-facing ribbon through a polyline, wider with distance so far ends stay a pixel or so. */
class Strip {
  readonly mesh: THREE.Mesh;
  private readonly pos: Float32Array;
  constructor(n: number, material: THREE.Material) {
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(n * 2 * 3);
    g.setAttribute("position", new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    const idx: number[] = [];
    for (let i = 0; i < n - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, material);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
  }
  private static t = new THREE.Vector3();
  private static v = new THREE.Vector3();
  private static s = new THREE.Vector3();
  private static a = new THREE.Vector3();
  private static b = new THREE.Vector3();
  /** Rebuilds the ribbon through `pts` (xyz triples). */
  set(pts: ArrayLike<number>, n: number, eye: THREE.Vector3) {
    const { t, v, s, a, b } = Strip;
    for (let i = 0; i < n; i++) {
      const j = Math.min(i + 1, n - 1), k = Math.max(i - 1, 0);
      a.set(pts[j * 3], pts[j * 3 + 1], pts[j * 3 + 2]);
      b.set(pts[k * 3], pts[k * 3 + 1], pts[k * 3 + 2]);
      t.subVectors(a, b).normalize();
      a.set(pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2]);
      v.subVectors(eye, a);
      const w = 0.006 + v.length() * 0.0009; // half-width: ~2.5 cm across at 8 m, ~1 px far off
      s.crossVectors(t, v.normalize()).normalize().multiplyScalar(w);
      this.pos.set([a.x + s.x, a.y + s.y, a.z + s.z, a.x - s.x, a.y - s.y, a.z - s.z], i * 6);
    }
    (this.mesh.geometry.getAttribute("position") as THREE.BufferAttribute).needsUpdate = true;
  }
}

/** A web splat: eight spokes and a broken ring, facing +z, one metre across. */
function splatGeometry() {
  const v: number[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    v.push(0, 0, 0, Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0);
    for (const r of [0.22, 0.4]) {
      const b = a + (Math.PI * 2) / 8;
      v.push(Math.cos(a) * r, Math.sin(a) * r, 0, Math.cos(b) * r * 0.92, Math.sin(b) * r * 0.92, 0);
    }
  }
  return new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
}

const lineColour = new THREE.Color("#e9edf3");

/**
 * Webs: a press on empty scene (or W) shoots one from the hero's wrist to
 * what is under the pointer, over 0.18 s, splatting where it sticks; it
 * hangs as a rope for 1.6 s, then lets go of the wrist and fades. At most
 * three at once. While the choreography swings the hero, a taut web runs
 * from the wrist to the anchor it names.
 */
export default function Webs() {
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);

  const built = useMemo(() => {
    const splatGeo = splatGeometry();
    const shots: Shot[] = [];
    for (let i = 0; i < MAX; i++) {
      const strip = new Strip(N, new THREE.MeshBasicMaterial({ color: lineColour, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true }));
      const splat = new THREE.LineSegments(splatGeo, new THREE.LineBasicMaterial({ color: lineColour, transparent: true, depthWrite: false }));
      splat.visible = false;
      shots.push({ rope: null, from: new THREE.Vector3(), hit: new THREE.Vector3(), stuck: false, born: -1e9, strip, splat });
    }
    const swing = new Strip(2, new THREE.MeshBasicMaterial({ color: lineColour, transparent: true, opacity: 0.92, depthWrite: false, side: THREE.DoubleSide, fog: true }));
    const group = new THREE.Group();
    group.name = "webs";
    for (const s of shots) group.add(s.strip.mesh, s.splat);
    group.add(swing.mesh);
    return { shots, swing, group, splatGeo };
  }, []);

  useEffect(() => bindWebShooter(), []);
  useEffect(
    () => () => {
      built.splatGeo.dispose();
      for (const o of [...built.shots.flatMap((s) => [s.strip.mesh, s.splat]), built.swing.mesh] as (THREE.Mesh | THREE.LineSegments)[]) {
        if (o instanceof THREE.Mesh) o.geometry.dispose();
        (o.material as THREE.Material).dispose();
      }
    },
    [built],
  );

  const tmp = useMemo(
    () => ({ ray: new THREE.Raycaster(), ndc: new THREE.Vector2(), wrist: new THREE.Vector3(), n: new THREE.Vector3(), m: new THREE.Matrix4(), q: new THREE.Quaternion(), pts: new Float32Array(N * 3), last: world.webShot?.t ?? 0 }), // a shot from before mount is not ours
    [],
  );

  /** The wrist the webs leave from: the hero's, or (without a hero on screen) low and right of the camera. */
  const wrist = (out: THREE.Vector3) => {
    if (heroLink.wrist) return heroLink.wrist(out);
    return out.set(0.35, -0.3, -0.6).applyQuaternion(camera.quaternion).add(camera.position);
  };

  const fire = (now: number, x: number, y: number) => {
    const shot = built.shots.reduce((a, b) => (b.born < a.born ? b : a));
    tmp.ray.setFromCamera(tmp.ndc.set(x, y), camera);
    tmp.ray.far = 900;
    const targets = world.scene?.set === 0 ? TARGETS.map((n) => scene.getObjectByName(n)).filter(Boolean) as THREE.Object3D[] : [];
    const hit = tmp.ray.intersectObjects(targets, true)[0];
    wrist(shot.from);
    shot.stuck = !!hit;
    shot.hit.copy(hit ? hit.point : tmp.ray.ray.at(REACH, shot.hit));
    shot.born = now;
    shot.rope = null;
    shot.splat.visible = false;
    if (hit) {
      // The surface normal in world space (instanced towers carry their own matrix).
      const n = tmp.n.copy(hit.face?.normal ?? tmp.ray.ray.direction.clone().negate());
      if (hit.face && hit.instanceId !== undefined && (hit.object as THREE.InstancedMesh).isInstancedMesh) {
        (hit.object as THREE.InstancedMesh).getMatrixAt(hit.instanceId, tmp.m);
        n.transformDirection(tmp.m);
      }
      if (hit.face) n.transformDirection(hit.object.matrixWorld);
      shot.splat.position.copy(hit.point).addScaledVector(n, 0.05);
      shot.splat.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
    }
    heroLink.aim = (heroLink.aim ?? new THREE.Vector3()).copy(shot.hit);
  };

  useFrame((_, dt) => {
    const now = performance.now() / 1000;
    const shotReq = world.webShot;
    if (shotReq && shotReq.t !== tmp.last) {
      tmp.last = shotReq.t;
      fire(now, shotReq.x, shotReq.y);
    }

    for (const s of built.shots) {
      const age = now - s.born;
      const alive = age < LIFE + FADE;
      s.strip.mesh.visible = alive;
      if (!alive) {
        s.splat.visible = false;
        continue;
      }
      const opacity = age < LIFE ? 0.95 : 0.95 * (1 - (age - LIFE) / FADE);
      (s.strip.mesh.material as THREE.MeshBasicMaterial).opacity = opacity;
      (s.splat.material as THREE.LineBasicMaterial).opacity = opacity;
      const held = age < LIFE ? wrist(tmp.wrist) : null;
      if (age < FIRE) {
        // In flight: a straight line from the wrist to the tip.
        const from = held ?? s.from, k = age / FIRE;
        for (let i = 0; i < N; i++) {
          const u = (i / (N - 1)) * k;
          tmp.pts[i * 3] = from.x + (s.hit.x - from.x) * u;
          tmp.pts[i * 3 + 1] = from.y + (s.hit.y - from.y) * u;
          tmp.pts[i * 3 + 2] = from.z + (s.hit.z - from.z) * u;
        }
        s.strip.set(tmp.pts, N, camera.position);
        continue;
      }
      if (!s.rope) {
        const from = held ?? s.from;
        s.rope = new WebRope(N, from.distanceTo(s.hit) * 1.02);
        s.rope.pin(from.toArray() as V3, s.hit.toArray() as V3);
        if (s.stuck) s.splat.visible = true;
      }
      s.rope.pin(held ? (held.toArray() as V3) : null, s.stuck ? (s.hit.toArray() as V3) : null);
      s.rope.step(Math.min(dt, 1 / 30));
      s.strip.set(s.rope.points, N, camera.position);
      if (s.splat.visible) s.splat.scale.setScalar(Math.min(1, (age - FIRE) / 0.12) * 1.2);
    }

    // The swing web, taut from the wrist to the named anchor.
    const sc = world.scene;
    const anchor = sc && sc.set === 0 && sc.hero === "swing" ? SWING_ANCHORS[sc.anchor] : null;
    built.swing.mesh.visible = !!anchor;
    if (anchor) {
      wrist(tmp.wrist);
      tmp.pts.set([tmp.wrist.x, tmp.wrist.y, tmp.wrist.z, anchor[0], anchor[1], anchor[2]]);
      built.swing.set(tmp.pts, 2, camera.position);
    }
  });

  return <primitive object={built.group} />;
}
