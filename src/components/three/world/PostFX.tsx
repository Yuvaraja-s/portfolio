import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { world } from "../../../lib/world";
import { stations } from "./stations";

/**
 * Bloom: bright glyphs, the particle core, neon word edges and the warp
 * streaks glow. Stronger mid-flight, softer while you read. Taking over
 * rendering (priority 1) replaces R3F's own render call.
 */
export function Bloom() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);

  const { composer, bloom } = useMemo(() => {
    const composer = new EffectComposer(gl);
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.7, 0.55, 0.32);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
    return { composer, bloom };
  }, [gl, scene, camera]);

  useEffect(() => {
    composer.setPixelRatio(Math.min(gl.getPixelRatio(), 1.5));
    composer.setSize(size.width, size.height);
  }, [composer, gl, size]);

  useEffect(() => () => composer.dispose(), [composer]);

  useFrame((_, delta) => {
    const target = 0.55 + world.warp * 0.9 - world.reading * 0.25;
    bloom.strength += (target - bloom.strength) * Math.min(1, delta * 4);
    composer.render(delta);
  }, 1);

  return null;
}

const tmp = new THREE.Color();
const BG = new THREE.Color("#05070d");

/** Tints the fog toward each section's colour, so depth takes on its mood. */
export function FogMood() {
  const scene = useThree((s) => s.scene);
  const tints = useMemo(() => stations.map((s) => BG.clone().lerp(new THREE.Color(s.edge), 0.09)), []);
  useFrame((_, delta) => {
    const fog = scene.fog as THREE.Fog | null;
    if (!fog) return;
    const s = THREE.MathUtils.clamp(world.station, 0, stations.length - 1);
    const i0 = Math.floor(s);
    const i1 = Math.min(i0 + 1, stations.length - 1);
    tmp.copy(tints[i0]).lerp(tints[i1], s - i0);
    fog.color.lerp(tmp, Math.min(1, delta * 2));
  });
  return null;
}
