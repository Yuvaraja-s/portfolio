import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { world } from "../../lib/world";
import { sense } from "../../components/hud/useSpiderSense";

/**
 * The sixth sense on screen: a red ripple running out from the hero's head,
 * pulling the image outward round it, with a red edge closing in. Strength
 * = world.sense. Reads the finished frame (display colours), so at strength
 * 0 it gives back exactly the picture it was handed.
 */
const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const fragmentShader = /* glsl */ `
  uniform sampler2D frame;
  uniform float strength;
  uniform vec2 center;
  uniform float aspect;
  uniform float time;
  varying vec2 vUv;
  void main() {
    vec2 d = vUv - center;
    float r = length(vec2(d.x * aspect, d.y));
    vec2 dir = r > 1e-4 ? d / r : vec2(0.0);
    // Rings running outward from the hero, fading with distance.
    float ring = sin(r * 38.0 - time * 7.0) * exp(-r * 2.6);
    vec2 uv = vUv - dir * ring * 0.012 * strength;
    // A touch of red/blue split along the ripple.
    float split = 0.004 * strength * (0.4 + 0.6 * abs(ring));
    vec3 c;
    c.r = texture2D(frame, uv - dir * split).r;
    c.g = texture2D(frame, uv).g;
    c.b = texture2D(frame, uv + dir * split).b;
    // The red edge: the frame's border warms and darkens as the sense rises.
    vec2 e = abs(vUv - 0.5) * 2.0;
    float edge = smoothstep(0.55, 1.15, max(e.x, e.y) * 0.6 + length(e) * 0.4);
    c = mix(c, c * vec3(1.3, 0.4, 0.42) + vec3(0.22, 0.0, 0.02), edge * strength);
    // The rings themselves glow faintly red.
    c += vec3(0.3, 0.02, 0.04) * max(ring, 0.0) * strength;
    gl_FragColor = vec4(c, 1.0);
  }`;

/**
 * Takes over the city's rendering: the scene exactly as before, and — only
 * while the sense is up — the finished frame copied and drawn back through
 * the ripple. No intermediate render target, so the picture does not shift
 * when the effect starts (the custom sky, cloud and rain shaders write
 * display colours, which a linear composer would convert again).
 */
export default function PostFX() {
  const gl = useThree((st) => st.gl);
  const scene = useThree((st) => st.scene);
  const camera = useThree((st) => st.camera);

  const fx = useMemo(() => {
    const material = new THREE.ShaderMaterial({
      uniforms: { frame: { value: null as THREE.Texture | null }, strength: { value: 0 }, center: { value: new THREE.Vector2(0.5, 0.5) }, aspect: { value: 1 }, time: { value: 0 } },
      vertexShader,
      fragmentShader,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
    quad.frustumCulled = false;
    const overlay = new THREE.Scene();
    overlay.add(quad);
    return { material, quad, overlay, view: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), size: new THREE.Vector2(), origin: new THREE.Vector2(), texture: null as THREE.FramebufferTexture | null };
  }, []);

  useEffect(() => () => {
    fx.texture?.dispose();
    fx.material.dispose();
    fx.quad.geometry.dispose();
  }, [fx]);

  useFrame(({ clock }) => {
    gl.render(scene, camera);
    if (world.sense <= 0.002) return;
    // The copy matches the drawing buffer (which follows the adaptive pixel ratio).
    gl.getDrawingBufferSize(fx.size);
    const t = fx.texture;
    if (!t || t.image.width !== fx.size.x || t.image.height !== fx.size.y) {
      t?.dispose();
      fx.texture = new THREE.FramebufferTexture(fx.size.x, fx.size.y);
      fx.material.uniforms.frame.value = fx.texture;
    }
    gl.copyFramebufferToTexture(fx.texture!, fx.origin);
    const u = fx.material.uniforms;
    u.strength.value = world.sense;
    u.time.value = clock.elapsedTime;
    u.aspect.value = fx.size.x / Math.max(1, fx.size.y);
    u.center.value.set(sense.ndc.x * 0.5 + 0.5, sense.ndc.y * 0.5 + 0.5);
    const clear = gl.autoClear;
    gl.autoClear = false;
    gl.render(fx.overlay, fx.view);
    gl.autoClear = clear;
  }, 1);

  return null;
}
