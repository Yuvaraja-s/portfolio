import { useEffect, useMemo, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { world } from "../../../lib/world";
import { heroStateOverride } from "../../../lib/testSwitches";
import { CharacterController } from "./CharacterController";
import { fitHeight, tracksReader } from "./clips";
import { HERO_MODEL, loadHero } from "./heroModel";
import { heroLink } from "./link";
import { measureModel } from "./measure";

/** The pointer counts as something to look at within this distance of the hero's head (m). */
const POINTER_REACH = 3;
/** How long the hero holds the web-shot pose after a web the visitor fires (ms). */
const SHOT_HOLD = 600;

/** Frees a loaded model's GPU resources. */
function disposeModel(root: THREE.Object3D) {
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.geometry.dispose();
    for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      for (const v of Object.values(m)) if (v instanceof THREE.Texture) v.dispose();
      m.dispose();
    }
  });
}

/**
 * The hero: the model from HERO_MODEL (the phone file on phones), scaled to
 * 1.8 m, standing where the choreography puts it, in the state it names.
 * In idle it watches the camera, or the pointer when that comes within 3 m.
 * If the model never loads the city carries on without a hero.
 */
export default function Hero({ phone }: { phone: boolean }) {
  const [gltf, setGltf] = useState<GLTF | null>(null);
  const camera = useThree((s) => s.camera);

  useEffect(() => {
    let live = true;
    void loadHero(phone).then((g) => {
      if (live) setGltf(g);
      else if (g) disposeModel(g.scene);
    });
    return () => {
      live = false;
    };
  }, [phone]);

  const rig = useMemo(() => {
    if (!gltf) return null;
    const model = gltf.scene;
    model.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) o.frustumCulled = false; // skinned bounds do not follow the pose
    });
    const box = measureModel(model);
    const s = fitHeight(box.min.toArray(), box.max.toArray(), HERO_MODEL.height);
    const centre = box.getCenter(new THREE.Vector3());
    model.scale.setScalar(s);
    model.rotation.y = HERO_MODEL.yaw;
    model.position.set(-centre.x * s, -box.min.y * s, -centre.z * s);
    const holder = new THREE.Group();
    holder.visible = false;
    holder.add(model);
    holder.updateMatrixWorld(true);
    const ctl = new CharacterController(model, gltf.animations);
    return { holder, ctl, wrist: (out: THREE.Vector3) => ctl.wrist(out) };
  }, [gltf]);

  useEffect(
    () => () => {
      if (!rig || !gltf) return;
      heroLink.wrist = null;
      rig.ctl.dispose();
      disposeModel(gltf.scene);
    },
    [rig, gltf],
  );

  const tmp = useMemo(() => ({ ray: new THREE.Raycaster(), head: new THREE.Vector3(), near: new THREE.Vector3(), ndc: new THREE.Vector2() }), []);
  useFrame((_, dt) => {
    if (!rig) return;
    const sc = world.scene;
    const forced = heroStateOverride();
    let state = forced ?? sc?.hero ?? "hidden";
    // A web the visitor fires: the idle hero shoots it and watches where it goes.
    const shot = world.webShot && performance.now() - world.webShot.t < SHOT_HOLD;
    if (shot && state === "idle" && !forced) state = "webShot";
    rig.holder.visible = state !== "hidden";
    heroLink.wrist = rig.holder.visible ? rig.wrist : null;
    if (sc) {
      rig.holder.position.set(sc.heroPos[0], sc.heroPos[1], sc.heroPos[2]);
      rig.holder.rotation.y = sc.heroYaw;
    }
    rig.ctl.setState(state);
    if (tracksReader(state)) {
      // The camera, unless the pointer's ray passes within reach of the head (over the shoulder on the wall, clamped).
      tmp.head.copy(rig.holder.position).y += HERO_MODEL.height * 0.9; // eye height is near enough for a 3 m test
      tmp.ray.setFromCamera(tmp.ndc.set(world.pointer.x, world.pointer.y), camera);
      tmp.ray.ray.closestPointToPoint(tmp.head, tmp.near);
      rig.ctl.lookAt(tmp.near.distanceTo(tmp.head) < POINTER_REACH ? tmp.near : camera.position);
    } else rig.ctl.lookAt(shot && heroLink.aim ? heroLink.aim : null);
    rig.ctl.update(dt);
  });

  return rig ? (
    <group name="hero">
      <primitive object={rig.holder} />
    </group>
  ) : null;
}
