import * as THREE from "three";
import type { HeroState } from "../choreography";
import { HERO_CLIPS, STAND_IN_BONES, buildStandInClips, clipFor, isOneShot, type HeroClip } from "./clips";

const YAW_MAX = THREE.MathUtils.degToRad(50);
const PITCH_MAX = THREE.MathUtils.degToRad(30);
/** Share of the look-at turn taken by the neck; the head takes the rest. */
const NECK_SHARE = 0.4;

/** "mixamorig:Spine1", "mixamorigSpine1", "Armature|Spine1" → "spine1". */
const canonical = (name: string) => name.slice(Math.max(name.lastIndexOf("|"), name.lastIndexOf(":")) + 1).replace(/^mixamorig\d*/i, "").toLowerCase();

const v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion();
const e1 = new THREE.Euler();

/**
 * Drives a rigged model through the hero's states: the model's own clips
 * where `clipFor` finds one, stand-in clips (rebased onto this model's rest
 * pose) otherwise, 0.3 s crossfades, and a clamped head-and-neck look-at
 * added on top. Missing bones are skipped, never fatal.
 */
export class CharacterController {
  private readonly mixer: THREE.AnimationMixer;
  private readonly bone = new Map<string, THREE.Object3D>();
  private readonly own: THREE.AnimationClip[];
  private readonly actions = new Map<HeroClip, THREE.AnimationAction>();
  private standIns: Record<HeroClip, THREE.AnimationClip> | null = null;
  private current: THREE.AnimationAction | null = null;
  private state: HeroState = "hidden";
  private target: THREE.Vector3 | null = null;
  private yaw = 0;
  private pitch = 0;
  private readonly neckRest: THREE.Quaternion | null;
  private readonly headRest: THREE.Quaternion | null;

  constructor(private readonly root: THREE.Object3D, clips: THREE.AnimationClip[]) {
    this.own = clips;
    this.mixer = new THREE.AnimationMixer(root);
    const wanted = new Set(["hips", ...STAND_IN_BONES.map((b) => b.toLowerCase()), "lefttoebase", "righttoebase"]);
    root.traverse((o) => {
      const c = canonical(o.name);
      if (!wanted.has(c)) return;
      const had = this.bone.get(c);
      if (!had || ((o as THREE.Bone).isBone && !(had as THREE.Bone).isBone)) this.bone.set(c, o);
    });
    this.neckRest = this.bone.get("neck")?.quaternion.clone() ?? null;
    this.headRest = this.bone.get("head")?.quaternion.clone() ?? null;
  }

  /** Switch state; `fade` is the crossfade in seconds. `hidden` keeps the last pose. */
  setState(s: HeroState, fade = 0.3): void {
    if (s === this.state) return;
    this.state = s;
    if (s === "hidden") return;
    const next = this.action(s);
    if (next === this.current) return;
    next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1);
    if (this.current && fade > 0) next.crossFadeFrom(this.current, fade, false);
    else this.current?.stop();
    next.play();
    this.current = next;
  }

  /** Turn the head toward a world point (clamped ±50° yaw, ±30° pitch), or back to the front with null. */
  lookAt(p: THREE.Vector3 | null): void {
    this.target = p ? (this.target ?? new THREE.Vector3()).copy(p) : null;
  }

  /** The right hand's world position (where webs leave from), or a point at chest height without one. */
  wrist(out: THREE.Vector3): THREE.Vector3 {
    const hand = this.bone.get("righthand");
    if (hand) return hand.getWorldPosition(out);
    const chest = this.bone.get("spine2") ?? this.bone.get("spine1");
    if (chest) return chest.getWorldPosition(out);
    this.root.getWorldPosition(out);
    return out.add(v1.set(0, 1.3, 0).applyQuaternion(this.root.getWorldQuaternion(q1)).multiply(this.root.getWorldScale(v2)));
  }

  update(dt: number): void {
    // Start the look-at bones from rest so the additive below never piles up on bones no clip animates.
    const neck = this.bone.get("neck"), head = this.bone.get("head");
    if (neck && this.neckRest) neck.quaternion.copy(this.neckRest);
    if (head && this.headRest) head.quaternion.copy(this.headRest);
    this.mixer.update(dt);

    let ty = 0, tp = 0;
    if (this.target && head) {
      const to = this.root.worldToLocal(v1.copy(this.target));
      const from = this.root.worldToLocal(head.getWorldPosition(v2));
      to.sub(from);
      ty = THREE.MathUtils.clamp(Math.atan2(to.x, to.z), -YAW_MAX, YAW_MAX);
      tp = THREE.MathUtils.clamp(Math.atan2(to.y, Math.hypot(to.x, to.z)), -PITCH_MAX, PITCH_MAX);
    }
    const k = 1 - Math.exp(-Math.min(dt, 0.1) * 6);
    this.yaw += (ty - this.yaw) * k;
    this.pitch += (tp - this.pitch) * k;
    if (Math.abs(this.yaw) + Math.abs(this.pitch) < 1e-4) return;
    if (neck) this.turn(neck, head ? NECK_SHARE : 1);
    if (head) this.turn(head, neck ? 1 - NECK_SHARE : 1);
  }

  dispose(): void {
    this.mixer.stopAllAction();
    this.mixer.uncacheRoot(this.root);
  }

  /** Adds a share of the look-at turn, given in character space, to a bone's current pose. */
  private turn(b: THREE.Object3D, share: number) {
    // Parent orientation relative to the character root: P = root⁻¹ · parent.
    const P = b.parent ? b.parent.getWorldQuaternion(q1).premultiply(this.root.getWorldQuaternion(q2).invert()) : q1.identity();
    const d = q2.setFromEuler(e1.set(-this.pitch * share, this.yaw * share, 0, "YXZ"));
    // local' = P⁻¹ · d · P · local
    b.quaternion.premultiply(P).premultiply(d).premultiply(P.invert());
  }

  private action(s: HeroClip): THREE.AnimationAction {
    let a = this.actions.get(s);
    if (a) return a;
    const name = clipFor(s, this.own.map((c) => c.name));
    const clip = (name && this.own.find((c) => c.name === name)) || this.standIn(s);
    a = this.mixer.clipAction(clip);
    if (isOneShot(s)) {
      a.setLoop(THREE.LoopOnce, 1);
      a.clampWhenFinished = true;
    }
    this.actions.set(s, a);
    return a;
  }

  /** The stand-in clip for a state, rebased onto this model's bones and rest pose. */
  private standIn(s: HeroClip): THREE.AnimationClip {
    if (!this.standIns) {
      this.root.updateWorldMatrix(true, true);
      const names = new Map<string, string>(); // Mixamo name → this model's bone
      for (const m of ["Hips", ...STAND_IN_BONES]) if (this.bone.has(m.toLowerCase())) names.set(m, m);
      const raw = buildStandInClips([...names.keys()]);
      const rootInv = this.root.getWorldQuaternion(new THREE.Quaternion()).invert();
      const rootMatInv = this.root.matrixWorld.clone().invert();
      const hipsHeight = this.hipsHeight();
      const rebased = {} as Record<HeroClip, THREE.AnimationClip>;
      for (const c of HERO_CLIPS) {
        const tracks = raw[c].tracks.map((t) => {
          const [mix, prop] = t.name.split(".");
          const node = this.bone.get(mix.toLowerCase())!;
          const values = new Float32Array(t.values.length);
          if (prop === "quaternion") {
            // Character-space delta d onto rest r: local = P⁻¹ · d · P · r.
            const P = node.parent ? node.parent.getWorldQuaternion(new THREE.Quaternion()).premultiply(rootInv) : new THREE.Quaternion();
            const Pi = P.clone().invert();
            for (let i = 0; i < t.values.length; i += 4) {
              q1.copy(Pi).multiply(q2.fromArray(t.values, i)).multiply(P).multiply(node.quaternion).normalize();
              q1.toArray(values, i);
            }
            return new THREE.QuaternionKeyframeTrack(`${node.name}.quaternion`, Array.from(t.times), Array.from(values));
          }
          // Hips offset in hip heights, character space → the hips' parent space.
          const toParent = node.parent ? new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().multiplyMatrices(rootMatInv, node.parent.matrixWorld).invert()) : new THREE.Matrix3();
          for (let i = 0; i < t.values.length; i += 3) {
            v1.fromArray(t.values, i).multiplyScalar(hipsHeight).applyMatrix3(toParent).add(node.position);
            v1.toArray(values, i);
          }
          return new THREE.VectorKeyframeTrack(`${node.name}.position`, Array.from(t.times), Array.from(values));
        });
        rebased[c] = new THREE.AnimationClip(raw[c].name, raw[c].duration, tracks);
      }
      this.standIns = rebased;
    }
    return this.standIns[s];
  }

  /** Height of the hips above the feet in character-root units (1 when it cannot tell). */
  private hipsHeight(): number {
    const hips = this.bone.get("hips");
    if (!hips) return 1;
    const inv = this.root.matrixWorld.clone().invert();
    const y = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv).y;
    const feet = ["leftfoot", "rightfoot", "lefttoebase", "righttoebase"].map((n) => this.bone.get(n)).filter(Boolean) as THREE.Object3D[];
    const h = y(hips) - (feet.length ? Math.min(...feet.map(y)) : 0);
    return h > 1e-6 ? h : 1;
  }
}
