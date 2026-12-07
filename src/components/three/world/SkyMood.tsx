import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { world } from "../../../lib/world";
import { MOODS } from "../../../lib/mood";
import { HORIZON, MOON_COLOR, ZENITH } from "./seaTheme";

// The sea shaders read display (sRGB) values; see seaTheme.
const srgb = (c: THREE.Color, hex: string) => c.set(hex).convertLinearToSRGB();
const tZenith = new THREE.Color();
const tHorizon = new THREE.Color();
const tMoon = new THREE.Color();
const tFog = new THREE.Color();
const tAccent = new THREE.Color();

/**
 * Eases the sky, sea and fog toward the chosen mood, and lets the project in
 * the crate tint the horizon. The colours are shared by every sea shader, so
 * changing them here retints the whole world.
 */
export default function SkyMood() {
  const fog = useThree((s) => s.scene.fog) as THREE.Fog | null;

  useFrame((_, delta) => {
    const m = MOODS[world.mood] ?? MOODS.noir;
    srgb(tZenith, m.zenith);
    srgb(tHorizon, m.horizon);
    srgb(tMoon, m.moon);
    tFog.set(m.fog);

    // A project accent warms the horizon a little (more while reading Work).
    const accent = world.accent ?? world.sceneAccent;
    if (accent) {
      srgb(tAccent, accent).multiplyScalar(0.32);
      tHorizon.lerp(tAccent, 0.45);
      tFog.lerp(tAccent.set(accent).multiplyScalar(0.12), 0.4);
    }

    const k = 1 - Math.exp(-2.2 * delta);
    ZENITH.lerp(tZenith, k);
    HORIZON.lerp(tHorizon, k);
    MOON_COLOR.lerp(tMoon, k);
    fog?.color.lerp(tFog, k);
  });

  return null;
}
