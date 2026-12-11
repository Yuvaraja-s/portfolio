import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { CharacterController } from "./CharacterController";

/** A small Mixamo-named skeleton in a T-pose, facing +z; `skip` leaves bones out. */
function rig(skip: string[] = []) {
  const root = new THREE.Group();
  const bones: Record<string, THREE.Bone> = {};
  const add = (name: string, parent: THREE.Object3D, x: number, y: number, z = 0) => {
    if (skip.includes(name)) return parent;
    const b = new THREE.Bone();
    b.name = name;
    b.position.set(x, y, z);
    parent.add(b);
    return (bones[name] = b);
  };
  const hips = add("Hips", root, 0, 1);
  const spine2 = add("Spine2", add("Spine1", add("Spine", hips, 0, 0.1), 0, 0.12), 0, 0.12);
  add("Head", add("Neck", spine2, 0, 0.15), 0, 0.1);
  for (const [side, s] of [["Right", -1], ["Left", 1]] as const) {
    add(`${side}Hand`, add(`${side}ForeArm`, add(`${side}Arm`, add(`${side}Shoulder`, spine2, s * 0.06, 0.1), s * 0.1, 0), s * 0.26, 0), s * 0.25, 0);
    add(`${side}Foot`, add(`${side}Leg`, add(`${side}UpLeg`, hips, s * 0.1, -0.05), 0, -0.45), 0, -0.45);
  }
  root.updateMatrixWorld(true);
  return { root, bones };
}

const angle = (a: THREE.Quaternion, b: THREE.Quaternion) => a.angleTo(b);
const spineTurn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), 0.5);
const modelIdle = new THREE.AnimationClip("Armature|Idle", 1, [
  new THREE.QuaternionKeyframeTrack("Spine.quaternion", [0, 1], [...spineTurn.toArray(), ...spineTurn.toArray()]),
]);

describe("CharacterController", () => {
  it("plays the model's own clip when it has one", () => {
    const { root, bones } = rig();
    const c = new CharacterController(root, [modelIdle]);
    c.setState("idle", 0);
    c.update(0.1);
    expect(angle(bones.Spine.quaternion, spineTurn)).toBeLessThan(1e-4);
    c.dispose();
  });

  it("falls back to a stand-in for states the model has no clip for", () => {
    const { root, bones } = rig();
    const rest = bones.RightArm.quaternion.clone();
    const c = new CharacterController(root, [modelIdle]);
    c.setState("webShot", 0);
    c.update(0.2);
    expect(angle(bones.RightArm.quaternion, rest)).toBeGreaterThan(0.3);
    c.dispose();
  });

  it("animates every visible state with no clips and with bones missing", () => {
    for (const skip of [[], ["RightHand", "LeftArm", "LeftForeArm", "LeftHand", "Neck"]]) {
      const { root, bones } = rig(skip);
      const rest = Object.fromEntries(Object.entries(bones).map(([k, b]) => [k, b.quaternion.clone()]));
      const restPos = Object.fromEntries(Object.entries(bones).map(([k, b]) => [k, b.position.clone()]));
      const c = new CharacterController(root, []);
      for (const s of ["swing", "land", "crouch", "idle", "crawl", "jump", "webShot", "heroPose", "transition"] as const) {
        c.setState(s, 0);
        c.update(0.3);
        const moved = Object.entries(bones).some(([k, b]) => angle(b.quaternion, rest[k]) > 0.01 || b.position.distanceTo(restPos[k]) > 1e-4);
        expect(moved, `${s} (skipping ${skip.join(",") || "none"})`).toBe(true);
      }
      c.setState("hidden");
      c.update(0.1);
      c.dispose();
    }
  });

  it("turns the head toward a target, clamped to 50° of yaw, without drifting", () => {
    const { root, bones } = rig();
    const c = new CharacterController(root, []);
    c.setState("idle", 0);
    c.lookAt(new THREE.Vector3(20, 1.5, 0.5)); // almost straight out to the hero's left
    for (let i = 0; i < 240; i++) c.update(1 / 60);
    const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(bones.Head.getWorldQuaternion(new THREE.Quaternion()));
    const yaw = THREE.MathUtils.radToDeg(Math.atan2(fwd.x, fwd.z));
    expect(yaw).toBeGreaterThan(40);
    expect(yaw).toBeLessThan(56); // the 50° clamp plus the idle clip's own sway
    const q = bones.Head.quaternion.clone();
    c.update(1 / 60);
    expect(angle(bones.Head.quaternion, q)).toBeLessThan(0.02); // the additive does not pile up frame on frame
    c.lookAt(null);
    for (let i = 0; i < 240; i++) c.update(1 / 60);
    const back = new THREE.Vector3(0, 0, 1).applyQuaternion(bones.Head.getWorldQuaternion(new THREE.Quaternion()));
    expect(Math.abs(THREE.MathUtils.radToDeg(Math.atan2(back.x, back.z)))).toBeLessThan(8);
    c.dispose();
  });

  it("tilts the head down at a target below it and up at one above", () => {
    for (const [y, sign] of [[0.6, -1], [3.2, 1]] as const) {
      const { root, bones } = rig();
      const c = new CharacterController(root, []);
      c.setState("idle", 0);
      c.lookAt(new THREE.Vector3(0, y, 4)); // straight ahead, head at ~1.6
      for (let i = 0; i < 240; i++) c.update(1 / 60);
      const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(bones.Head.getWorldQuaternion(new THREE.Quaternion()));
      expect(Math.sign(fwd.y), `target at y ${y}: head forward ${fwd.toArray().map((v) => v.toFixed(2))}`).toBe(sign);
      expect(Math.abs(fwd.x)).toBeLessThan(0.05);
      c.dispose();
    }
  });

  it("reports the right hand's world position as the wrist, or a point at chest height without one", () => {
    const { root, bones } = rig();
    root.position.set(5, 60, -2);
    root.updateMatrixWorld(true);
    const c = new CharacterController(root, []);
    expect(c.wrist(new THREE.Vector3()).distanceTo(bones.RightHand.getWorldPosition(new THREE.Vector3()))).toBeLessThan(1e-6);
    const bare = rig(["RightHand"]);
    bare.root.position.set(5, 60, -2);
    bare.root.updateMatrixWorld(true);
    const w = new CharacterController(bare.root, []).wrist(new THREE.Vector3());
    expect(w.y).toBeGreaterThan(60.9);
    c.dispose();
  });
});
