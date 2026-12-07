import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { readStation, world } from "../../../lib/world";
import { stations } from "./stations";

const tmpPos = new THREE.Vector3();
const tmpLook = new THREE.Vector3();
const tmpDir = new THREE.Vector3();
const tmpSide = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const tmpFwd = new THREE.Vector3();

const sstep = (a: number, b: number, x: number) => {
  const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Just above the swell, where the hero dive ends before it breaks the surface. */
const DIVE_FLOOR = -5.2;

/** Lowest the camera may dip: clear of the tallest storm crests (sea at y = -6). */
const SKIM_FLOOR = -2.8;

type Shot = {
  /** Camera height change at mid-flight (+ up, - down). */
  rise: number;
  /** Look-target height change: negative looks down at the sea. */
  tilt: number;
  /** Sideways arc out of the path, for an orbiting move. */
  swing: number;
  /** Dolly back along the view line. */
  pullBack: number;
  /** Roll into the turn, in radians. */
  bank: number;
};

/** One shot per leg, repeating every four sections. */
const SHOTS: Shot[] = [
  // Crane up and back off the hero, revealing the sea.
  { rise: 3.2, tilt: -0.8, swing: 0, pullBack: 5, bank: 0.04 },
  // Skim low over the waves, banking hard.
  { rise: -2.2, tilt: -0.6, swing: 0, pullBack: 2.5, bank: 0.12 },
  // Arc out to the side, orbiting the next word.
  { rise: 0.8, tilt: 0, swing: 6, pullBack: 3, bank: 0.07 },
  // High crane, looking down on the storm.
  { rise: 5, tilt: -2, swing: 0, pullBack: 4, bank: 0.03 },
];

/**
 * Flies the camera along a spline through every section's station.
 * Scroll picks the point on the path and the pointer adds parallax. Each
 * flight between sections is a different shot (crane, skim, arc, high
 * crane, see SHOTS), with a lens that widens mid-flight, so the trip plays
 * like an edited sequence.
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

    // Each leg of the trip is filmed as a different shot, so the flights read
    // like an edited sequence rather than one repeated move. All of them are
    // shaped by `travel`, so every shot starts and lands exactly on a station.
    const legIndex = Math.floor(next);
    const shot = SHOTS[legIndex % SHOTS.length];
    const side = Math.floor(legIndex / SHOTS.length) % 2 === 0 ? 1 : -1;
    tmpPos.y += shot.rise * travel;
    tmpLook.y += shot.tilt * travel;
    if (shot.swing) {
      tmpSide.crossVectors(tmpDir, UP).normalize();
      tmpPos.addScaledVector(tmpSide, shot.swing * side * travel);
    }
    tmpPos.addScaledVector(tmpDir, -travel * shot.pullBack);
    // Hero dive (pinned hero, scroll-driven): crane up over the sea, then
    // plunge forward and down to the surface, looking into the water. It
    // fades out over the flight to About, so the hand-off is seamless.
    const diveP = world.dive;
    const dive = (1 - THREE.MathUtils.clamp(next, 0, 1)) * (diveP > 0 ? 1 : 0);
    const crane = Math.sin(THREE.MathUtils.clamp(diveP / 0.55, 0, 1) * Math.PI) * 3.4;
    const drop = sstep(0.28, 0.86, diveP);
    tmpFwd.copy(tmpDir).setY(0).normalize();
    tmpPos.addScaledVector(tmpFwd, 7.5 * sstep(0.1, 0.86, diveP) * dive);
    tmpPos.y += (crane - 4.9 * drop) * dive;
    tmpLook.addScaledVector(tmpFwd, 4 * drop * dive);
    tmpLook.y += (-0.9 * crane / 3.4 - 10.5 * drop) * dive;
    // The skim dives toward the waves but never into a crest.
    tmpPos.y = Math.max(tmpPos.y, THREE.MathUtils.lerp(SKIM_FLOOR, DIVE_FLOOR, Math.min(1, drop * dive * 1.2)));

    camera.position.copy(tmpPos);
    camera.lookAt(tmpLook);

    // Bank into each move, alternating direction per leg of the journey.
    const dir = legIndex % 2 === 0 ? 1 : -1;
    camera.rotateZ(travel * shot.bank * dir + mouse.current.x * -0.015 + drop * dive * 0.22);

    // Wider lens mid-flight, a slight punch-in at rest, and a slow breathing zoom.
    const boost = Math.min(speed.current * 6, 9) + (world.touring ? 2 : 0);
    const breathe = Math.sin(state.clock.elapsedTime * 0.3) * 1.2;
    const fov = THREE.MathUtils.damp(camera.fov, 53 + travel * 16 + boost + breathe + drop * dive * 16, 3, delta);
    if (Math.abs(fov - camera.fov) > 0.01) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
  }, -1);

  return null;
}
