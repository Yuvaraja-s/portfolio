import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { readStation, world } from "../../lib/world";
import { stations } from "./stations";
import { depthAtStation } from "./depth";
import { WATER_Y } from "./seaTheme";
import { underAmount } from "./waterline";
import { stationDamping } from "./deep";
import { depthNorm } from "./depth";
import { audio } from "../../lib/audio";

const tmpPos = new THREE.Vector3();
const tmpLook = new THREE.Vector3();

/**
 * The dive: scroll picks a point on one smooth path from the surface down
 * to the seabed and back up. The pointer adds a little parallax. Writes the
 * current depth and how far under the water the camera is.
 */
export default function CameraRig() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const last = stations.length - 1;

  // Centripetal splines never overshoot, so the camera can't pop above the
  // surface between two deep stops.
  const { posCurve, lookCurve } = useMemo(
    () => ({
      posCurve: new THREE.CatmullRomCurve3(stations.map((s) => new THREE.Vector3(...s.pos)), false, "centripetal"),
      lookCurve: new THREE.CatmullRomCurve3(stations.map((s) => new THREE.Vector3(...s.look)), false, "centripetal"),
    }),
    []
  );

  const smoothStation = useRef(0);
  const sentDepth = useRef(-1);
  const mouse = useRef(new THREE.Vector2());

  // While the scene runs, it drives the music's depth. When it stops (context lost), hand back to the gauge at the current depth.
  useEffect(() => {
    world.sceneLive = true;
    return () => {
      world.sceneLive = false;
      audio.setDepth(depthNorm(depthAtStation(readStation())));
    };
  }, []);

  // Runs before the other frame callbacks so everything reads this frame's station.
  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    // Heavier in the deep: 30 % slower between projects and education (pressure).
    const next = THREE.MathUtils.damp(smoothStation.current, readStation(), stationDamping(smoothStation.current), delta);
    smoothStation.current = next;
    world.station = next;
    world.depth = depthAtStation(next);

    const t = THREE.MathUtils.clamp(next / last, 0, 1);
    posCurve.getPoint(t, tmpPos);
    lookCurve.getPoint(t, tmpLook);

    mouse.current.x = THREE.MathUtils.damp(mouse.current.x, world.pointer.x, 2.5, delta);
    mouse.current.y = THREE.MathUtils.damp(mouse.current.y, world.pointer.y, 2.5, delta);
    tmpPos.x += mouse.current.x * 0.45;
    tmpPos.y += mouse.current.y * 0.25;
    tmpLook.x += mouse.current.x * 0.12;
    tmpLook.y += mouse.current.y * 0.08;

    camera.position.copy(tmpPos);
    camera.lookAt(tmpLook);

    const frac = next - Math.floor(next);
    const travel = Math.sin(frac * Math.PI);
    world.warp = travel;
    const settled = THREE.MathUtils.clamp(next * 2, 0, 1) * (1 - travel);
    world.reading = THREE.MathUtils.damp(world.reading, settled, 3, delta);
    world.under = underAmount(camera.position.y, WATER_Y);

    // The music muffles with depth and opens up again on surfacing.
    const heard = depthNorm(world.depth) * world.under;
    if (Math.abs(heard - sentDepth.current) > 0.005) {
      sentDepth.current = heard;
      audio.setDepth(heard);
    }

    // A touch wider while moving between chapters, and a slow breath at rest.
    const breathe = Math.sin(state.clock.elapsedTime * 0.25) * 0.6;
    const fov = THREE.MathUtils.damp(camera.fov, 55 + travel * 4 + breathe, 3, delta);
    if (Math.abs(fov - camera.fov) > 0.01) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
  }, -1);

  return null;
}
