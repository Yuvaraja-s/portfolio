import { useEffect, useMemo, useState, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { readStation, world } from "../../../lib/world";
import { intro } from "../../../lib/intro";
import { buildTimeline, createScene, INTRO_SPAN, timeAt } from "../choreography";

/** How far the view leans towards the pointer: ±1.5°. */
const PARALLAX = (1.5 * Math.PI) / 180;

/**
 * Drives the city camera from the scroll position: each frame it seeks the
 * choreography timeline to the reader's station (or the intro's progress
 * while they are still at the top), publishes the state as world.scene for
 * the rest of the scene, and points the camera along it. The black fade is
 * a DOM layer over the canvas, so it costs no GPU work.
 */
export default function CameraDirector({ fade }: { fade: RefObject<HTMLDivElement> }) {
  const camera = useThree((st) => st.camera) as THREE.PerspectiveCamera;
  const [rig] = useState(() => {
    const s = createScene();
    return { s, tl: buildTimeline(s) };
  });
  const tmp = useMemo(() => ({ target: new THREE.Vector3(), lean: { x: 0, y: 0 }, shownFade: -1 }), []);

  useEffect(() => {
    world.scene = rig.s;
    return () => {
      rig.tl.kill();
      if (world.scene === rig.s) world.scene = null;
    };
  }, [rig]);

  useFrame((_, dt) => {
    const { s, tl } = rig;
    const station = readStation();
    world.station = station;
    // Scrolling (or a nav jump) away from the top skips the rest of the intro for good.
    if (station > 0.02) world.intro = 1;
    else if (world.intro < 1 && intro.hasEntered()) world.intro = Math.min(1, world.intro + Math.min(dt, 0.1) / INTRO_SPAN);
    tl.time(timeAt(station, world.intro));

    // Pointer lean, eased by real time so a slow frame rate does not lag it.
    const k = 1 - Math.pow(1 - 0.06, Math.min(10, dt * 60));
    tmp.lean.x += (world.pointer.x - tmp.lean.x) * k;
    tmp.lean.y += (world.pointer.y - tmp.lean.y) * k;

    camera.position.set(s.camPos[0], s.camPos[1], s.camPos[2]);
    camera.lookAt(tmp.target.set(s.camTarget[0], s.camTarget[1], s.camTarget[2]));
    camera.rotateY(-tmp.lean.x * PARALLAX);
    camera.rotateX(tmp.lean.y * PARALLAX);
    if (s.roll) camera.rotateZ(s.roll);
    if (camera.fov !== s.fov) {
      camera.fov = s.fov;
      camera.updateProjectionMatrix();
    }
    if (fade.current && tmp.shownFade !== s.fade) {
      fade.current.style.opacity = String(s.fade);
      tmp.shownFade = s.fade;
    }
  });
  return null;
}
