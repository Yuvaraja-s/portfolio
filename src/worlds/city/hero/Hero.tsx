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
import { cinematicMaterials } from "./cinematic";
import type { HeroState } from "../choreography";

/** The pointer counts as something to look at within this distance of the hero's head (m). */
const POINTER_REACH = 3;
/** How long the hero holds the web-shot pose after a web the visitor fires (ms). */
const SHOT_HOLD = 600;

/** States in which the hero's feet are on a floor (so the contact shadow shows). */
const GROUNDED: HeroState[] = ["land", "crouch", "idle", "webShot", "heroPose"];

/** A soft round shadow: black, densest in the middle, nothing at the rim. */
function contactShadow(): THREE.Mesh {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  if (g) {
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, "rgba(0,0,0,0.85)");
    r.addColorStop(0.45, "rgba(0,0,0,0.45)");
    r.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
  }
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 1.5),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false, opacity: 0.7 }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.015;
  mesh.renderOrder = 1;
  return mesh;
}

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
    // The film look (physical skin, wool and wet coat) on desktops; phones keep the lighter standard shading.
    if (!phone) cinematicMaterials(model);
    const ctl = new CharacterController(model, gltf.animations);
    // Lit like the video: a warm sodium rim from the avenue glow behind, a faint cool fill from the sky; and its shadow on the roof.
    const lights = new THREE.Group();
    const rim = new THREE.PointLight("#ffa25a", 0, 9, 2);
    rim.position.set(-2.2, 2.6, -3);
    const fill = new THREE.PointLight("#9fb2ff", 0, 8, 2);
    fill.position.set(2.5, 1.8, 3);
    if (!phone) lights.add(rim, fill);
    const shadow = contactShadow();
    lights.add(shadow);
    return { holder, ctl, lights, shadow, rim, fill, wrist: (out: THREE.Vector3) => ctl.wrist(out) };
  }, [gltf, phone]);

  useEffect(
    () => () => {
      if (!rig || !gltf) return;
      heroLink.wrist = null;
      rig.shadow.geometry.dispose();
      const sm = rig.shadow.material as THREE.MeshBasicMaterial;
      sm.map?.dispose();
      sm.dispose();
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
      rig.lights.position.copy(rig.holder.position);
    }
    // The lights stay in the scene (a changing light count recompiles every shader) and go dark with the hero.
    rig.rim.intensity = rig.holder.visible && !phone ? 28 : 0;
    rig.fill.intensity = rig.holder.visible && !phone ? 2 : 0;
    rig.shadow.visible = rig.holder.visible && GROUNDED.includes(state);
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
      <primitive object={rig.lights} />
    </group>
  ) : null;
}
