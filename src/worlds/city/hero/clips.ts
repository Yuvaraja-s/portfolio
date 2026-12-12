import * as THREE from "three";
import type { HeroState } from "../choreography";

export type HeroClip = Exclude<HeroState, "hidden">;

export const HERO_CLIPS: HeroClip[] = ["idle", "land", "crouch", "swing", "crawl", "jump", "webShot", "heroPose", "transition"];

/** Clip-name words a model's own animations might use for each state. */
const ALIASES: Record<HeroClip, string[]> = {
  idle: ["idle", "breath"],
  land: ["land"],
  crouch: ["crouch"],
  swing: ["swing", "hang"],
  crawl: ["crawl", "climb"],
  jump: ["jump"],
  webShot: ["shoot", "web", "throw"],
  heroPose: ["pose", "hero", "victory"],
  transition: ["turn", "transition"],
};

/**
 * The model's own clip for a state, or null: matched case-insensitively on
 * the part after the last `|` (exporters prefix the armature), whole names
 * before names that merely contain an alias.
 */
export function clipFor(state: HeroState, available: string[]): string | null {
  if (state === "hidden") return null;
  const short = available.map((n) => n.slice(n.lastIndexOf("|") + 1).toLowerCase());
  for (const a of ALIASES[state]) {
    const i = short.indexOf(a);
    if (i >= 0) return available[i];
  }
  for (const a of ALIASES[state]) {
    const i = short.findIndex((s) => s.includes(a));
    if (i >= 0) return available[i];
  }
  return null;
}

/** Scale that makes a model `height` tall from its bounding box; 1 for a flat or broken box. */
export function fitHeight(min: [number, number, number], max: [number, number, number], height: number): number {
  const h = max[1] - min[1];
  return Number.isFinite(h) && h > 1e-6 ? height / h : 1;
}

/* ------------------------------------------------------------------ */
/* Stand-in clips for models without their own.                        */
/* A pose is a rotation per bone in character space (the model faces   */
/* +z, +x is its left, +y up), as XYZ Euler angles in radians, plus     */
/* `hips`: [dy, dz] as fractions of the hips' height above the feet.    */
/* CharacterController rebases them onto each model's own rest pose.    */
/* ------------------------------------------------------------------ */

/** Bone name → [x, y, z] radians; `hips` → [dy, dz]. */
type Pose = Record<string, number[] | undefined>;
type ClipDef = { duration: number; loop: boolean; at: (t: number) => Pose };

/** Bones the stand-ins move, Mixamo names. Every clip gets a track on each one the model has. */
const FINGERS = ["Index", "Middle", "Ring", "Pinky"] as const;
const FINGER_BONES = FINGERS.flatMap((f) => [1, 2, 3].flatMap((j) => [`LeftHand${f}${j}`, `RightHand${f}${j}`]));

export const STAND_IN_BONES = [
  "Spine", "Spine1", "Spine2", "Neck", "Head",
  "RightArm", "RightForeArm", "RightHand", "LeftArm", "LeftForeArm", "LeftHand",
  "RightUpLeg", "RightLeg", "RightFoot", "LeftUpLeg", "LeftLeg", "LeftFoot",
  ...FINGER_BONES, "LeftHandThumb1", "LeftHandThumb2", "RightHandThumb1", "RightHandThumb2",
];

const TAU = Math.PI * 2;
/**
 * Fingers curled toward the palm by `left` and `right` (radians at the first
 * knuckle; ~0.35 relaxed, ~1.4 a fist). In the T-pose rest the left fingers
 * point +x and the right −x, palms down, so a curl is a turn about −z on the
 * left and +z on the right; the little finger curls a little more.
 */
const hands = (left: number, right: number): Pose => {
  const out: Pose = {};
  FINGERS.forEach((f, n) => {
    const k = 1 + n * 0.08;
    [1, 1.15, 0.85].forEach((j, i) => {
      out[`LeftHand${f}${i + 1}`] = [0, 0, -left * k * j];
      out[`RightHand${f}${i + 1}`] = [0, 0, right * k * j];
    });
  });
  out.LeftHandThumb1 = [0, 0.25 + left * 0.2, -0.1];
  out.LeftHandThumb2 = [0, 0, -left * 0.4];
  out.RightHandThumb1 = [0, -0.25 - right * 0.2, 0.1];
  out.RightHandThumb2 = [0, 0, right * 0.4];
  return out;
};
/** Hands at rest: loosely curled, as nobody holds them flat. */
const RELAXED = hands(0.35, 0.35);

/** Arms relaxed at the sides, elbows a little forward. */
const ARMS: Pose = { RightArm: [0, 0, 1.3], LeftArm: [0, 0, -1.3], RightForeArm: [0, 0.25, 0], LeftForeArm: [0, -0.25, 0] };
/** A deep squat with feet flat. */
const squat = (thigh: number, shin: number): Pose => ({
  RightUpLeg: [thigh, 0, -0.08], LeftUpLeg: [thigh, 0, 0.08],
  RightLeg: [shin, 0, 0], LeftLeg: [shin, 0, 0],
  RightFoot: [-(thigh + shin), 0, 0], LeftFoot: [-(thigh + shin), 0, 0],
});

/** Interpolates key poses (smoothly) at times `ts`. */
function keyed(ts: number[], poses: Pose[]): (t: number) => Pose {
  return (t) => {
    let i = 0;
    while (i < ts.length - 2 && t > ts[i + 1]) i++;
    const u = THREE.MathUtils.clamp((t - ts[i]) / (ts[i + 1] - ts[i]), 0, 1);
    const k = u * u * (3 - 2 * u);
    const a = poses[i], b = poses[i + 1], out: Pose = {};
    for (const bone of new Set([...Object.keys(a), ...Object.keys(b)])) {
      if (bone === "hips") continue;
      const p = a[bone] ?? [0, 0, 0], q = b[bone] ?? [0, 0, 0];
      out[bone] = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k];
    }
    const ha = a.hips ?? [0, 0], hb = b.hips ?? [0, 0];
    out.hips = [ha[0] + (hb[0] - ha[0]) * k, ha[1] + (hb[1] - ha[1]) * k];
    return out;
  };
}

const DEFS: Record<HeroClip, ClipDef> = {
  // Breathing: the chest rises and falls ±2° over 4 s.
  // Breathing over 4 s, with a slow side-to-side shift of weight through the spine, so a standing hero never reads as frozen.
  idle: {
    duration: 4,
    loop: true,
    at: (t) => {
      const b = Math.sin((TAU * t) / 4);
      const sway = Math.sin((TAU * t) / 4 + 0.6);
      return {
        ...ARMS,
        Spine: [-0.03 * b, 0, 0.06 * sway], Spine1: [-0.04 * b, 0, -0.02 * sway], Spine2: [-0.045 * b, 0, -0.015 * sway],
        Head: [0.025 * b, 0, -0.03 * sway], // no turn: the look-at owns where the head points
        RightArm: [0, 0, 1.36 - 0.04 * b], LeftArm: [0, 0, -1.36 + 0.04 * b],
      };
    },
  },
  // Touch-down: legs reaching, then the squash with one hand to the roof.
  land: {
    duration: 0.7,
    loop: false,
    at: keyed(
      [0, 0.22, 0.7],
      [
        { ...squat(-0.6, 0.9), RightArm: [0, 0.2, -0.4], LeftArm: [0, -0.2, 0.4], Spine: [0.1, 0, 0], hips: [-0.05, 0] },
        { ...squat(-1.15, 1.95), RightArm: [0, 0.35, 1.45], RightForeArm: [0, 0.1, 0], LeftArm: [0, -0.4, -0.8], LeftForeArm: [0, -0.5, 0], Spine: [0.5, 0, 0], Spine1: [0.15, 0, 0], Head: [-0.45, 0, 0], hips: [-0.42, 0.04] },
        { ...squat(-1.0, 1.8), RightArm: [0, 0.4, 1.45], RightForeArm: [0, 0.2, 0], LeftArm: [0, -0.3, -0.9], LeftForeArm: [0, -0.6, 0], Spine: [0.45, 0, 0], Spine1: [0.1, 0, 0], Head: [-0.4, 0, 0], hips: [-0.38, 0.03] },
      ],
    ),
  },
  // Low and watchful: one hand down, the other out, breathing.
  crouch: {
    duration: 3,
    loop: true,
    at: (t) => {
      const b = Math.sin((TAU * t) / 3);
      return { ...squat(-1.0, 1.8), RightArm: [0, 0.45, 1.45], RightForeArm: [0, 0.2, 0], LeftArm: [0, -0.3, -0.9], LeftForeArm: [0, -0.6, 0], Spine: [0.45, 0, 0], Spine1: [0.1, 0, 0], Spine2: [0.02 * b, 0, 0], Head: [-0.4, 0, 0], hips: [-0.38, 0.03] };
    },
  },
  // Hanging from the web: right arm up, left out, legs trailing and pedalling.
  swing: {
    duration: 1.6,
    loop: true,
    at: (t) => {
      const s = Math.sin((TAU * t) / 1.6);
      return {
        RightArm: [0, 0.1, -1.4], RightForeArm: [0, 0.1, 0], RightHand: [0, 0, -0.2],
        LeftArm: [0, -0.5, -0.6], LeftForeArm: [0, -0.4, 0],
        Spine: [-0.15, 0, 0.06 * s], Spine1: [-0.05, 0, 0],
        RightUpLeg: [0.3 + 0.15 * s, 0, 0], LeftUpLeg: [-0.15 - 0.15 * s, 0, 0],
        RightLeg: [0.6, 0, 0], LeftLeg: [1.0, 0, 0],
      };
    },
  },
  // Four-limb crawl, chest to the wall (+z), limbs alternating every 0.6 s.
  crawl: {
    duration: 1.2,
    loop: true,
    at: (t) => {
      const s = Math.sin((TAU * t) / 1.2);
      return {
        Spine: [0.5, 0, 0.08 * s], Spine1: [0.15, 0, 0], Head: [-0.6, 0, 0],
        RightArm: [0, 0.6, -0.6 - 0.35 * s], RightForeArm: [0, 0.5 + 0.2 * s, 0],
        LeftArm: [0, -0.6, 0.6 - 0.35 * s], LeftForeArm: [0, -0.5 + 0.2 * s, 0],
        RightUpLeg: [-0.9 - 0.3 * s, 0, -0.7], LeftUpLeg: [-0.9 + 0.3 * s, 0, 0.7],
        RightLeg: [1.6, 0, 0], LeftLeg: [1.6, 0, 0],
        hips: [-0.2, 0],
      };
    },
  },
  // Crouch, spring, tuck in the air, open out.
  jump: {
    duration: 0.8,
    loop: false,
    at: keyed(
      [0, 0.15, 0.45, 0.8],
      [
        { ...ARMS, ...squat(-0.7, 1.2), Spine: [0.3, 0, 0], hips: [-0.2, 0] },
        { ...squat(0.1, 0.2), RightArm: [0, 0.4, -1.1], LeftArm: [0, -0.4, 1.1], Spine: [-0.1, 0, 0], hips: [0, 0] },
        { ...squat(-1.3, 1.8), RightArm: [0, 0.6, 0.2], LeftArm: [0, -0.6, -0.2], RightForeArm: [0, 0.8, 0], LeftForeArm: [0, -0.8, 0], Spine: [0.35, 0, 0], hips: [0, 0] },
        { RightUpLeg: [0.2, 0, 0], LeftUpLeg: [-0.3, 0, 0], RightLeg: [0.4, 0, 0], LeftLeg: [0.7, 0, 0], RightArm: [0, 0.2, -0.9], LeftArm: [0, -0.2, 0.9], Spine: [-0.1, 0, 0], hips: [0, 0] },
      ],
    ),
  },
  // Arm out straight at the target, wrist flicked up, shoulder turned in.
  webShot: {
    duration: 0.6,
    loop: false,
    at: keyed(
      [0, 0.12, 0.45, 0.6],
      [
        { ...ARMS },
        { ...ARMS, RightArm: [0, 1.45, -0.05], RightForeArm: [0, 0, 0], RightHand: [0, 0, -0.9], Spine1: [0, 0.25, 0], Head: [0, 0.1, 0] },
        { ...ARMS, RightArm: [0, 1.45, -0.05], RightForeArm: [0, 0, 0], RightHand: [0, 0, -0.95], Spine1: [0, 0.25, 0], Head: [0, 0.1, 0] },
        { ...ARMS, RightArm: [0, 1.3, 0.1], RightForeArm: [0, 0.1, 0], RightHand: [0, 0, -0.6], Spine1: [0, 0.2, 0], Head: [0, 0.08, 0] },
      ],
    ),
  },
  // One knee down, fist to the roof, looking up.
  heroPose: {
    duration: 3,
    loop: true,
    at: (t) => {
      const b = Math.sin((TAU * t) / 3);
      return {
        LeftUpLeg: [-1.5, 0, 0.1], LeftLeg: [1.5, 0, 0], LeftFoot: [0, 0, 0],
        RightUpLeg: [0.15, 0, -0.1], RightLeg: [1.55, 0, 0], RightFoot: [0.3, 0, 0],
        RightArm: [0, 0.15, 1.5], RightHand: [0, 0, 0.3], ...hands(0.45, 1.4),
        LeftArm: [0, -0.6, -1.0], LeftForeArm: [0, -0.4, 0],
        Spine: [0.6, 0, 0], Spine1: [0.25, 0, 0], Spine2: [0.02 * b, 0, 0], Head: [-0.8, 0, 0],
        hips: [-0.5, 0],
      };
    },
  },
  // A quick turn of the shoulders, arms swinging with it.
  transition: {
    duration: 0.9,
    loop: false,
    at: keyed(
      [0, 0.45, 0.9],
      [
        { ...ARMS },
        { ...ARMS, Spine: [0, 0.3, 0], Spine1: [0, 0.2, 0], Head: [0, 0.2, 0], RightArm: [0, 0.5, 1.2], LeftArm: [0, 0.5, -1.2] },
        { ...ARMS },
      ],
    ),
  },
};

const FPS = 15;
const euler = new THREE.Euler();
const quat = new THREE.Quaternion();

/**
 * Stand-in clips for every visible state, on whichever of the Mixamo-named
 * `bones` exist: quaternion tracks holding character-space rotations, and a
 * `Hips.position` track holding [0, dy, dz] in hip heights. Loops end on
 * exactly their first frame.
 */
export function buildStandInClips(bones: string[]): Record<HeroClip, THREE.AnimationClip> {
  const have = new Set(bones);
  const used = STAND_IN_BONES.filter((b) => have.has(b));
  const out = {} as Record<HeroClip, THREE.AnimationClip>;
  for (const name of HERO_CLIPS) {
    const def = DEFS[name];
    const n = Math.max(2, Math.round(def.duration * FPS) + 1);
    const times = Array.from({ length: n }, (_, i) => (i / (n - 1)) * def.duration);
    // Every pose starts from relaxed hands; a clip that sets its own fingers wins.
    const poses = times.map((t, i) => ({ ...RELAXED, ...def.at(def.loop && i === n - 1 ? 0 : t) }));
    const tracks: THREE.KeyframeTrack[] = [];
    for (const bone of used) {
      const values: number[] = [];
      let prev: THREE.Quaternion | null = null;
      for (const p of poses) {
        const e = p[bone] ?? [0, 0, 0];
        quat.setFromEuler(euler.set(e[0], e[1], e[2]));
        if (prev && prev.dot(quat) < 0) quat.set(-quat.x, -quat.y, -quat.z, -quat.w); // the short way round
        values.push(quat.x, quat.y, quat.z, quat.w);
        prev = (prev ?? new THREE.Quaternion()).copy(quat);
      }
      tracks.push(new THREE.QuaternionKeyframeTrack(`${bone}.quaternion`, times, values));
    }
    if (have.has("Hips")) tracks.push(new THREE.VectorKeyframeTrack("Hips.position", times, poses.flatMap((p) => [0, p.hips?.[0] ?? 0, p.hips?.[1] ?? 0])));
    out[name] = new THREE.AnimationClip(`standIn|${name}`, def.duration, tracks);
  }
  return out;
}

/** Whether a state's clip plays once and holds its last frame. */
export const isOneShot = (s: HeroClip) => !DEFS[s].loop;

/** States in which the head turns to the reader (the camera, or the pointer within reach): idle on the roof, crawling the wall. */
export const tracksReader = (s: HeroState): boolean => s === "idle" || s === "crawl";
