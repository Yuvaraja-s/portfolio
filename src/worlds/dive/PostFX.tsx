import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { world } from "../../lib/world";
import { WATER_Y } from "./seaTheme";
import { meniscusRow, waterlineMix } from "./waterline";
import { createWaterLinePass } from "./WaterLine";
import { waterColor } from "./waterGrade";
import { arrivedAt } from "./deep";

const RIPPLE_SECONDS = 1.6;

const fwd = new THREE.Vector3();
const up = new THREE.Vector3();

/**
 * The world's post-processing. Bloom (desktop): bright stars, shafts and the
 * window overhead glow, softer while you read. The water line: the split
 * screen while the camera crosses the surface; it is skipped entirely away
 * from the surface. With neither active (a phone away from the surface) the
 * scene renders straight to the screen. Taking over rendering (priority 1)
 * replaces R3F's own render call.
 */
export default function PostFX({ bloom: withBloom, waterline: withWaterline }: { bloom: boolean; waterline: boolean }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);

  const ripple = useRef({ last: null as number | null, t: -1 });

  const { composer, bloom, line } = useMemo(() => {
    const composer = new EffectComposer(gl);
    composer.addPass(new RenderPass(scene, camera));
    const bloom = withBloom ? new UnrealBloomPass(new THREE.Vector2(256, 256), 0.7, 0.55, 0.32) : null;
    if (bloom) composer.addPass(bloom);
    const line = withWaterline ? createWaterLinePass() : null;
    if (line) {
      waterColor(0, line.uniforms.uTint.value);
      composer.addPass(line);
    }
    composer.addPass(new OutputPass());
    return { composer, bloom, line };
  }, [gl, scene, camera, withBloom, withWaterline]);

  useEffect(() => {
    composer.setPixelRatio(Math.min(gl.getPixelRatio(), 1.5));
    composer.setSize(size.width, size.height);
    line?.uniforms.uTexel.value.set(1 / composer.renderTarget1.width, 1 / composer.renderTarget1.height);
  }, [composer, line, gl, size]);

  useEffect(() => () => composer.dispose(), [composer]);

  useFrame((state, delta) => {
    if (bloom) {
      const target = 0.45 - world.reading * 0.2;
      bloom.strength += (target - bloom.strength) * Math.min(1, delta * 4);
    }

    let crossing = false;
    let rippling = false;
    if (line) {
      // Pressure: a faint ripple each time the camera settles on a deep stop.
      const r = ripple.current;
      const arrived = arrivedAt(world.station, r.last);
      if (arrived !== null) {
        r.last = arrived;
        r.t = 0;
      } else if (Math.abs(world.station - Math.round(world.station)) > 0.25) {
        r.last = null; // left the stop: the next arrival ripples again
      }
      if (r.t >= 0) r.t = r.t + delta / RIPPLE_SECONDS >= 1 ? -1 : r.t + delta / RIPPLE_SECONDS;
      rippling = r.t >= 0;
      line.uniforms.uRipple.value = r.t;

      const mix = waterlineMix(camera.position.y, WATER_Y);
      crossing = mix > 0;
      line.enabled = crossing || rippling;
      line.uniforms.uMix.value = crossing ? mix : 0;
      line.uniforms.uAspect.value = size.width / Math.max(1, size.height);
      if (crossing) {
        camera.getWorldDirection(fwd);
        up.set(0, 1, 0).applyQuaternion(camera.quaternion);
        const u = line.uniforms;
        u.uMix.value = mix;
        u.uRow.value = meniscusRow(camera.position.y, WATER_Y, {
          forwardY: fwd.y,
          upY: up.y,
          tanHalfFov: Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)),
        });
        u.uTime.value = state.clock.elapsedTime;
      }
    }

    if (bloom || crossing || rippling) composer.render(delta);
    else gl.render(scene, camera);
  }, 1);

  return null;
}
