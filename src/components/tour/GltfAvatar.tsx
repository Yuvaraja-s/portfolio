import { useEffect, useMemo, useRef } from "react";
import { useFrame, useLoader } from "@react-three/fiber";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import type { Gesture } from "../../lib/tour";
import type { AvatarMode } from "./AvatarStage";
import { guide } from "../../lib/guide";

type Props = { url: string; mode: AvatarMode; gesture: Gesture; speaking: boolean };

/** Clip names to look for, in order, for each situation (matched case-insensitively). */
const CLIPS: Record<string, string[]> = {
  travel: ["fly", "float", "walk", "run"],
  done: ["celebrate", "cheer", "wave"],
  wave: ["wave", "greet", "hello"],
  point: ["point", "show", "talk", "idle"],
  think: ["think", "idle"],
  talk: ["talk", "explain", "idle"],
  celebrate: ["celebrate", "cheer", "wave"],
};

type Pose = "idle" | "talk" | "point" | "wave" | "think" | "celebrate" | "travel";

/* ------------------------------------------------------------------ */
/* Procedural rig for models without animation clips.                  */
/* Directions are in the avatar's own space: it faces +Z, +X is its    */
/* left (screen right when it faces the camera), +Y is up.             */
/* ------------------------------------------------------------------ */

type ArmPose = { upper: THREE.Vector3; fore: THREE.Vector3 };
type BodyPose = { left: ArmPose; right: ArmPose; lean: number; turn: number; headTilt: number };

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).normalize();
const arm = (upper: THREE.Vector3, fore: THREE.Vector3): ArmPose => ({ upper, fore });

/** Target pose for a moment in time (t = seconds) — some poses move. */
function poseAt(pose: Pose, t: number): BodyPose {
  const idleL = arm(v(0.22, -1, 0.04), v(0.12, -1, 0.3));
  const idleR = arm(v(-0.22, -1, 0.04), v(-0.12, -1, 0.3));
  switch (pose) {
    case "talk": {
      const a = Math.sin(t * 2.3) * 0.25;
      const b = Math.sin(t * 2.9 + 1.2) * 0.25;
      return {
        left: arm(v(0.32, -1, 0.25), v(0.35 + a, -0.15 + b * 0.5, 1)),
        right: arm(v(-0.32, -1, 0.25), v(-0.35 - b, -0.1 + a * 0.5, 1)),
        lean: 0.02,
        turn: Math.sin(t * 0.8) * 0.08,
        headTilt: Math.sin(t * 1.7) * 0.05,
      };
    }
    case "point":
      return {
        left: arm(v(1, 0.18, 0.45), v(1, 0.22, 0.5)),
        right: arm(v(-0.3, -1, 0.15), v(-0.25, -0.6, 0.9)),
        lean: 0.03,
        turn: 0.15,
        headTilt: -0.06,
      };
    case "wave": {
      const w = Math.sin(t * 9) * 0.45;
      return {
        left: idleL,
        right: arm(v(-0.95, 0.55, 0.1), v(-0.15 + w, 1, 0.2)),
        lean: 0,
        turn: -0.05,
        headTilt: 0.08,
      };
    }
    case "think":
      return {
        left: arm(v(0.25, -1, 0.35), v(-0.6, 0.15, 0.9)),
        right: arm(v(-0.3, -1, 0.4), v(0.35, 0.95, 0.45)),
        lean: 0.04,
        turn: 0.1,
        headTilt: 0.12,
      };
    case "celebrate": {
      const p = Math.sin(t * 9) * 0.2;
      return {
        left: arm(v(0.55, 1, 0.05), v(0.25 + p, 1, 0.1)),
        right: arm(v(-0.55, 1, 0.05), v(-0.25 - p, 1, 0.1)),
        lean: -0.04,
        turn: 0,
        headTilt: -0.12,
      };
    }
    case "travel":
      return {
        left: arm(v(0.55, -0.75, -0.55), v(0.25, -0.8, -0.55)),
        right: arm(v(-0.55, -0.75, -0.55), v(-0.25, -0.8, -0.55)),
        lean: 0.28,
        turn: 0,
        headTilt: -0.18,
      };
    default: {
      // Idle is never frozen: slow breathing sway and a gentle weight shift.
      const sway = Math.sin(t * 0.7) * 0.04;
      return {
        left: arm(v(0.22 + sway * 0.5, -1, 0.04), v(0.12, -1, 0.3 + sway)),
        right: arm(v(-0.22 + sway * 0.5, -1, 0.04), v(-0.12, -1, 0.3 - sway)),
        lean: Math.sin(t * 0.45) * 0.015,
        turn: Math.sin(t * 0.5) * 0.06,
        headTilt: Math.sin(t * 0.37) * 0.04,
      };
    }
  }
}

/** The same pose for a guide facing the other way: arms swap sides, sideways motion flips. */
function mirrorPose(p: BodyPose): BodyPose {
  const flip = (d: THREE.Vector3) => new THREE.Vector3(-d.x, d.y, d.z);
  return {
    left: arm(flip(p.right.upper), flip(p.right.fore)),
    right: arm(flip(p.left.upper), flip(p.left.fore)),
    lean: p.lean,
    turn: -p.turn,
    headTilt: p.headTilt,
  };
}

const IDENTITY = new THREE.Quaternion();
const tmpSlerp = new THREE.Quaternion();
const tmpFull = new THREE.Quaternion();
/**
 * Moves direction `d` toward `goal` along the sphere (never through the
 * middle, so arms swing in arcs instead of snapping), by fraction k.
 */
function slerpDir(d: THREE.Vector3, goal: THREE.Vector3, k: number) {
  // (Two quaternions: slerpQuaternions copies its first argument into the target.)
  tmpFull.setFromUnitVectors(d, goal);
  tmpSlerp.slerpQuaternions(IDENTITY, tmpFull, k);
  d.applyQuaternion(tmpSlerp).normalize();
}

const tmpA = new THREE.Vector3();
const tmpB = new THREE.Vector3();
const tmpQ = new THREE.Quaternion();
const tmpQ2 = new THREE.Quaternion();
const tmpQ3 = new THREE.Quaternion();
const AXIS_X = new THREE.Vector3(1, 0, 0);
const AXIS_Y = new THREE.Vector3(0, 1, 0);
const AXIS_Z = new THREE.Vector3(0, 0, 1);

/** Applies a world-space rotation to a bone (keeps its children attached). */
function rotateWorld(bone: THREE.Object3D, q: THREE.Quaternion) {
  if (!bone.parent) return;
  bone.parent.getWorldQuaternion(tmpQ2);
  bone.getWorldQuaternion(tmpQ3);
  tmpQ3.premultiply(q); // new world rotation
  bone.quaternion.copy(tmpQ2.invert().multiply(tmpQ3));
  bone.updateMatrixWorld(true);
}

/** Turns a bone so the segment to its child points along `dirWorld`. */
function aimBone(bone: THREE.Object3D, child: THREE.Object3D, dirWorld: THREE.Vector3) {
  bone.getWorldPosition(tmpA);
  child.getWorldPosition(tmpB);
  const current = tmpB.sub(tmpA).normalize();
  tmpQ.setFromUnitVectors(current, dirWorld);
  rotateWorld(bone, tmpQ);
}

type Rig = {
  bones: Record<string, THREE.Object3D | undefined>;
  rest: Map<THREE.Object3D, THREE.Quaternion>;
};

function findRig(scene: THREE.Object3D): Rig | null {
  const byName: Record<string, THREE.Object3D> = {};
  scene.traverse((o) => {
    if ((o as THREE.Bone).isBone) byName[o.name.replace(/^mixamorig:?/i, "")] ??= o;
  });
  const need = ["LeftArm", "LeftForeArm", "LeftHand", "RightArm", "RightForeArm", "RightHand", "Spine", "Head"];
  if (!need.every((n) => byName[n])) return null;
  const names = [...need, "Hips", "Spine1", "Spine2", "Neck"];
  const bones: Rig["bones"] = {};
  const rest = new Map<THREE.Object3D, THREE.Quaternion>();
  for (const n of names) {
    bones[n] = byName[n];
    if (byName[n]) rest.set(byName[n], byName[n].quaternion.clone());
  }
  return { bones, rest };
}

/** Face blendshapes: mouth for speech, eyes for blinking, a slight smile. */
function findMorphs(scene: THREE.Object3D) {
  const out: Record<string, { mesh: THREE.Mesh; index: number }[]> = {};
  scene.traverse((o) => {
    const mesh = o as THREE.Mesh;
    const dict = mesh.morphTargetDictionary;
    if (!dict || !mesh.morphTargetInfluences) return;
    for (const [name, index] of Object.entries(dict)) (out[name] ??= []).push({ mesh, index });
  });
  return out;
}

/**
 * Loads your avatar (public/avatar.glb) and brings it to life. With
 * animation clips it cross-fades between them; without, it poses the
 * skeleton procedurally (point, talk, wave, think, celebrate, fly).
 * Mouth, blink and smile blendshapes are driven if the model has them.
 */
export default function GltfAvatar({ url, mode, gesture, speaking }: Props) {
  // Compressed models are common from avatar exporters: support Draco and Meshopt.
  const gltf = useLoader(GLTFLoader, url, (loader) => {
    const draco = new DRACOLoader();
    draco.setDecoderPath("https://www.gstatic.com/draco/versioned/decoders/1.5.7/");
    loader.setDRACOLoader(draco);
    loader.setMeshoptDecoder(MeshoptDecoder);
  });
  const root = useRef<THREE.Group>(null);
  const mixer = useMemo(() => new THREE.AnimationMixer(gltf.scene), [gltf]);
  const current = useRef<THREE.AnimationAction | null>(null);
  const hasClips = gltf.animations.length > 0;
  const rig = useMemo(() => (hasClips ? null : findRig(gltf.scene)), [gltf, hasClips]);
  const morphs = useMemo(() => findMorphs(gltf.scene), [gltf]);

  // Smoothed pose state (directions + body angles), eased toward each new pose.
  const state = useRef<BodyPose | null>(null);
  const roll = useRef(0); // sideways head tilt, follows the facing
  const blink = useRef({ next: 2, phase: 0 });

  useEffect(() => {
    gltf.scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh) mesh.frustumCulled = false; // skinned bounds don't follow poses
    });
  }, [gltf]);

  // Normalise size: 2 units tall, feet on the ground, centred.
  const fitted = useMemo(() => {
    const box = new THREE.Box3().setFromObject(gltf.scene);
    const size = box.getSize(new THREE.Vector3());
    const scale = 2 / Math.max(size.y, 1e-3);
    const center = box.getCenter(new THREE.Vector3());
    return { scale, offset: new THREE.Vector3(-center.x * scale, -box.min.y * scale, -center.z * scale) };
  }, [gltf]);

  const pose: Pose = mode === "travel" ? "travel" : mode === "done" ? "celebrate" : gesture;

  useEffect(() => {
    if (!hasClips) return;
    const find = (name: string) => gltf.animations.find((a) => a.name.toLowerCase().includes(name));
    const situation = mode === "travel" ? "travel" : mode === "done" ? "done" : gesture;
    let clip: THREE.AnimationClip | undefined;
    for (const n of [...(CLIPS[situation] ?? []), "idle"]) if ((clip = find(n))) break;
    clip ??= gltf.animations[0];
    if (!clip) return;
    const next = mixer.clipAction(clip);
    if (current.current === next) return;
    next.reset().fadeIn(0.4).play();
    current.current?.fadeOut(0.4);
    current.current = next;
  }, [mode, gesture, gltf, mixer, hasClips]);

  useFrame((frame, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = frame.clock.elapsedTime;
    if (hasClips) mixer.update(delta);

    const r = root.current;
    if (r) {
      // Turn the body (in 3D) toward the direction of travel or what it's
      // pointing at: a real turn, not a flat mirror flip.
      const base = mode === "travel" ? 0.9 : gesture === "point" ? 0.55 : 0.25;
      const target = base * guide.facing;
      r.rotation.y += (target - r.rotation.y) * (1 - Math.exp(-4 * delta));
      const lift = mode === "travel" ? 0.22 + Math.sin(t * 3) * 0.05 : Math.sin(t * 1.6) * 0.008;
      r.position.y += (lift - r.position.y) * (1 - Math.exp(-5 * delta));
    }

    if (rig && r) {
      const raw = poseAt(pose, t);
      const goal = guide.facing < 0 ? mirrorPose(raw) : raw;
      // Calmer easing than before: gestures flow into each other instead of snapping.
      const k = 1 - Math.exp(-4.5 * delta);
      if (!state.current) state.current = goal;
      const s = state.current;
      slerpDir(s.left.upper, goal.left.upper, k);
      slerpDir(s.left.fore, goal.left.fore, k);
      slerpDir(s.right.upper, goal.right.upper, k);
      slerpDir(s.right.fore, goal.right.fore, k);
      s.lean += (goal.lean - s.lean) * k;
      s.turn += (goal.turn - s.turn) * k;
      s.headTilt += (goal.headTilt - s.headTilt) * k;
      roll.current += (s.headTilt * 0.4 * guide.facing - roll.current) * k;

      // Start each frame from the bind pose, then layer the pose on top.
      rig.rest.forEach((q, bone) => bone.quaternion.copy(q));
      gltf.scene.updateMatrixWorld(true);
      const avatarQ = r.getWorldQuaternion(new THREE.Quaternion());
      const toWorld = (d: THREE.Vector3) => d.clone().applyQuaternion(avatarQ).normalize();
      const worldAxis = (a: THREE.Vector3) => a.clone().applyQuaternion(avatarQ);

      const b = rig.bones;
      const breathe = Math.sin(t * 1.8) * 0.015;
      if (b.Spine) rotateWorld(b.Spine, new THREE.Quaternion().setFromAxisAngle(worldAxis(AXIS_X), s.lean + breathe));
      if (b.Spine1) rotateWorld(b.Spine1, new THREE.Quaternion().setFromAxisAngle(worldAxis(AXIS_Y), s.turn));
      aimBone(b.LeftArm!, b.LeftForeArm!, toWorld(s.left.upper));
      aimBone(b.LeftForeArm!, b.LeftHand!, toWorld(s.left.fore));
      aimBone(b.RightArm!, b.RightForeArm!, toWorld(s.right.upper));
      aimBone(b.RightForeArm!, b.RightHand!, toWorld(s.right.fore));
      if (b.Head) {
        const nod = speaking ? Math.sin(t * 6) * 0.03 : 0;
        rotateWorld(b.Head, new THREE.Quaternion().setFromAxisAngle(worldAxis(AXIS_X), s.headTilt * 0.6 + nod));
        rotateWorld(b.Head, new THREE.Quaternion().setFromAxisAngle(worldAxis(AXIS_Z), roll.current));
      }
    }

    // Face: speech, blinking and a slight smile while explaining.
    const set = (name: string, value: number, speed = 0.5) => {
      for (const { mesh, index } of morphs[name] ?? []) {
        const inf = mesh.morphTargetInfluences!;
        inf[index] += (value - inf[index]) * speed;
      }
    };
    const open = speaking ? 0.18 + 0.4 * Math.abs(Math.sin(t * 11) * Math.sin(t * 4.3)) : 0;
    set("jawOpen", open);
    set("mouthOpen", open);
    set("viseme_aa", open);
    const smile = mode === "done" || gesture === "wave" ? 0.6 : mode === "talk" ? 0.25 : 0.1;
    set("mouthSmileLeft", smile, 0.08);
    set("mouthSmileRight", smile, 0.08);

    const bl = blink.current;
    if (t > bl.next) {
      bl.phase = t;
      bl.next = t + 2.5 + Math.random() * 3;
    }
    const since = t - bl.phase;
    const lid = since < 0.16 ? Math.sin((since / 0.16) * Math.PI) : 0;
    set("eyeBlinkLeft", lid, 1);
    set("eyeBlinkRight", lid, 1);
  });

  return (
    <group ref={root}>
      <primitive object={gltf.scene} scale={fitted.scale} position={fitted.offset} />
    </group>
  );
}
