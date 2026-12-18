import { useEffect, useMemo, useState, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { readStation, world } from "../../../lib/world";
import { intro } from "../../../lib/intro";
import { buildTimeline, createScene, INTRO_SPAN, ROOF_Y, timeAt } from "../choreography";
import { heroFraming } from "./framing";
import { visitView, visitWeight, worldFor } from "../multiverse";
import { projects } from "../../../data/resume";
import { senseShake } from "../../../components/hud/sense";
import { useSpiderSense } from "../../../components/hud/useSpiderSense";
import { readingAt } from "./reading";
import { MATCH_CH1, matchView, matchWeight } from "./match";
import manifest from "../city2.json";

/** Where chapter 01's video sits in the frame (its object-position), so the match follows its crop. */
const CH1_FOCUS = manifest.chapters[0].focus;

const WORLDS = projects.map(worldFor);

/** How far the view leans towards the pointer: ±1.5°. */
const PARALLAX = (1.5 * Math.PI) / 180;

const REDUCED = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/**
 * Drives the city camera from the scroll position: each frame it seeks the
 * choreography timeline to the reader's station (or the intro's progress
 * while they are still at the top), publishes the state as world.scene for
 * the rest of the scene, and points the camera along it. The black fade is
 * a DOM layer over the canvas, so it costs no GPU work.
 */
/**
 * With `match` (the chapter videos behind the canvas), the intro and chapter 01
 * are seen through the rooftop video's own camera, so the hero lands on the
 * roof in the picture; the pointer lean, tremble and reframing, which the
 * still video cannot follow, step aside while it holds.
 */
export default function CameraDirector({ fade, match = false }: { fade: RefObject<HTMLDivElement>; match?: boolean }) {
  const camera = useThree((st) => st.camera) as THREE.PerspectiveCamera;
  const size = useThree((st) => st.size);
  const [rig] = useState(() => {
    const s = createScene();
    return { s, tl: buildTimeline(s) };
  });
  const tmp = useMemo(
    () => ({ target: new THREE.Vector3(), lean: { x: 0, y: 0 }, shownFade: -1, frame: { x: 0, y: 0, w: 0, h: 0 }, focus: 0, pos: [0, 0, 0], look: [0, 0, 0] }),
    [],
  );

  useEffect(() => {
    world.scene = rig.s;
    return () => {
      camera.clearViewOffset();
      rig.tl.kill();
      if (world.scene === rig.s) world.scene = null;
    };
  }, [rig, camera]);

  useFrame(({ clock }, dt) => {
    const { s, tl } = rig;
    const station = readStation();
    world.station = station;
    world.reading = readingAt(station);
    // Scrolling (or a nav jump) away from the top skips the rest of the intro for good.
    if (station > 0.02) world.intro = 1;
    else if (world.intro < 1 && intro.hasEntered()) world.intro = Math.min(1, world.intro + Math.min(dt, 0.1) / INTRO_SPAN);
    const time = timeAt(station, world.intro);
    tl.time(time);
    const m = match ? matchWeight(time) : 0;
    const free = 1 - m;

    // Pointer lean, eased by real time so a slow frame rate does not lag it.
    const k = 1 - Math.pow(1 - 0.06, Math.min(10, dt * 60));
    tmp.lean.x += (world.pointer.x - tmp.lean.x) * k;
    tmp.lean.y += (world.pointer.y - tmp.lean.y) * k;

    // Chapter 04: the camera leaves the choreography's path to visit the structure of the project being read.
    const { pos, look } = tmp;
    for (let k = 0; k < 3; k++) (pos[k] = s.camPos[k]), (look[k] = s.camTarget[k]);
    const visit = s.set === 2 ? visitWeight(station) : 0;
    if (visit > 0) {
      // Glides from structure to structure (outside the chapter it tracks the list directly, so entering starts in place).
      tmp.focus += (world.projectFocus - tmp.focus) * (1 - Math.pow(1 - 0.08, Math.min(10, dt * 60)));
      // Wide screens frame the structure right of the list's copy; portrait ones keep it centred.
      const v = visitView(tmp.focus, WORLDS, Math.min(1, Math.max(0, (size.width / Math.max(1, size.height) - 1) / 0.6)));
      for (let k = 0; k < 3; k++) {
        pos[k] += (v.pos[k] - pos[k]) * visit;
        look[k] += (v.target[k] - look[k]) * visit;
      }
    } else tmp.focus = world.projectFocus;
    let fov = s.fov;
    if (m > 0) {
      const v = matchView(MATCH_CH1, [0, ROOF_Y, 0], size.width, Math.max(1, size.height), CH1_FOCUS);
      for (let k = 0; k < 3; k++) {
        pos[k] += (v.pos[k] - pos[k]) * m;
        look[k] += (v.target[k] - look[k]) * m;
      }
      fov += (v.fov - fov) * m;
    }
    camera.position.set(pos[0], pos[1], pos[2]);
    camera.lookAt(tmp.target.set(look[0], look[1], look[2]));
    camera.rotateY(-tmp.lean.x * PARALLAX * free);
    camera.rotateX(tmp.lean.y * PARALLAX * free);
    if (s.roll) camera.rotateZ(s.roll * free);
    // The sixth sense trembles the view, at most 0.4° (none with reduced motion).
    if (world.sense > 0 && !REDUCED && free > 0) {
      const [sx, sy] = senseShake(world.sense, clock.elapsedTime);
      camera.rotateX(sx * free);
      camera.rotateY(sy * free);
    }
    // Chapter 01 frames the hero off centre, clear of the copy (framing.ts); the match camera frames it itself.
    const f0 = heroFraming(size.width / Math.max(1, size.height), station);
    const f = { x: f0.x * free || 0, y: f0.y * free || 0 };
    const fr = tmp.frame;
    const reframe = f.x !== fr.x || f.y !== fr.y || size.width !== fr.w || size.height !== fr.h;
    if (reframe) {
      Object.assign(fr, { x: f.x, y: f.y, w: size.width, h: size.height });
      if (f.x || f.y) camera.setViewOffset(size.width, size.height, f.x * size.width, f.y * size.height, size.width, size.height);
      else camera.clearViewOffset();
    }
    if (camera.fov !== fov || reframe) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    if (fade.current && tmp.shownFade !== s.fade) {
      fade.current.style.opacity = String(s.fade);
      tmp.shownFade = s.fade;
    }
  });
  // After the camera is placed: the hero's head is projected with this frame's view.
  useSpiderSense();
  return null;
}
