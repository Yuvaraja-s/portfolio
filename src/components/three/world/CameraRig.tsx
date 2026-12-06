import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { readStation, world } from "../../../lib/world";
import { stations } from "./stations";

const tmpPos = new THREE.Vector3();
const tmpLook = new THREE.Vector3();
const tmpDir = new THREE.Vector3();

/**
 * Flies the camera along a spline through every section's station.
 * Scroll picks the point on the path, the pointer adds parallax, and the
 * speed of travel adds a zoom-out/zoom-in dolly, FOV push and roll so
 * moves between sections feel like cinematic camera zooms.
 */
export default function CameraRig() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const last = stations.length - 1;

  const { posCurve, lookCurve } = useMemo(
    () => ({
      posCurve: new THREE.CatmullRomCurve3(stations.map((s) => new THREE.Vector3(...s.pos)), false, "catmullrom", 0.5),
      lookCurve: new THREE.CatmullRomCurve3(stations.map((s) => new THREE.Vector3(...s.look)), false, "catmullrom", 0.5),
    }),
    []
  );

  const smoothStation = useRef(0);
  const mouse = useRef(new THREE.Vector2());
  const speed = useRef(0);

  // Runs before the other frame callbacks so everything reads this frame's station.
  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const target = readStation();
    const prev = smoothStation.current;
    const next = THREE.MathUtils.damp(prev, target, 3.2, delta);
    smoothStation.current = next;
    world.station = next;

    const velocity = Math.abs(next - prev) / Math.max(delta, 1e-4);
    speed.current = THREE.MathUtils.damp(speed.current, velocity, 4, delta);

    const t = THREE.MathUtils.clamp(next / last, 0, 1);
    posCurve.getPoint(t, tmpPos);
    lookCurve.getPoint(t, tmpLook);

    mouse.current.x = THREE.MathUtils.damp(mouse.current.x, world.pointer.x, 2.5, delta);
    mouse.current.y = THREE.MathUtils.damp(mouse.current.y, world.pointer.y, 2.5, delta);
    tmpPos.x += mouse.current.x * 0.9;
    tmpPos.y += mouse.current.y * 0.55;
    tmpLook.x += mouse.current.x * 0.25;
    tmpLook.y += mouse.current.y * 0.15;

    // Zoom transition: mid-flight the camera dollies back along its view
    // line while the lens widens, then pushes in as it lands on the section.
    const frac = next - Math.floor(next);
    const travel = Math.sin(frac * Math.PI);
    world.warp = travel;
    // Reading: settled on any section past the hero.
    const settled = THREE.MathUtils.clamp(next * 2, 0, 1) * (1 - travel);
    world.reading = THREE.MathUtils.damp(world.reading, settled, 3, delta);
    tmpDir.subVectors(tmpLook, tmpPos).normalize();
    tmpPos.addScaledVector(tmpDir, -travel * 5);

    camera.position.copy(tmpPos);
    camera.lookAt(tmpLook);

    // Roll into each move, alternating direction per leg of the journey.
    const dir = Math.floor(next) % 2 === 0 ? 1 : -1;
    camera.rotateZ(Math.sin(frac * Math.PI) * 0.07 * dir + mouse.current.x * -0.015);

    // Wider lens mid-flight, a slight punch-in at rest, and a slow breathing zoom.
    const boost = Math.min(speed.current * 6, 9) + (world.touring ? 2 : 0);
    const breathe = Math.sin(state.clock.elapsedTime * 0.3) * 1.2;
    const fov = THREE.MathUtils.damp(camera.fov, 53 + travel * 16 + boost + breathe, 3, delta);
    if (Math.abs(fov - camera.fov) > 0.01) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
  }, -1);

  return null;
}
