import * as THREE from "three";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { NOISE_GLSL } from "./seaTheme";

/**
 * The water line: while the camera crosses the surface the screen splits.
 * Above a wavy meniscus the image is untouched; below it, it is tinted with
 * the shallow water colour, refracted (at most 1.5 % of the screen width) and
 * lightly blurred, with a thin bright line on the meniscus. Scroll moves the
 * camera, so scrolling back up reverses it.
 */
const WaterLineShader = {
  uniforms: {
    tDiffuse: { value: null },
    uMix: { value: 0 },
    uRow: { value: 0.5 },
    uTime: { value: 0 },
    uAspect: { value: 1 },
    uTexel: { value: new THREE.Vector2(1 / 1440, 1 / 900) },
    uTint: { value: new THREE.Color("#1b2a38") },
    uRipple: { value: -1 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uMix;
    uniform float uRow;
    uniform float uTime;
    uniform float uAspect;
    uniform vec2 uTexel;
    uniform vec3 uTint;
    uniform float uRipple; // pressure ripple progress 0..1 on arrival in the deep, < 0 when off
    varying vec2 vUv;
    ${NOISE_GLSL}
    void main() {
      vec2 uv = vUv;
      float ring = 0.0;
      if (uRipple >= 0.0) {
        // A faint ring of pressure running out from the centre of the screen.
        vec2 c = (vUv - 0.5) * vec2(uAspect, 1.0);
        float r = length(c);
        ring = exp(-pow((r - uRipple * 1.3) * 8.0, 2.0)) * (1.0 - uRipple);
        uv -= (c / max(r, 1e-4)) / vec2(uAspect, 1.0) * ring * 0.004;
      }
      vec4 base = texture2D(tDiffuse, uv);
      base.rgb *= 1.0 + ring * 0.05;
      float x = vUv.x;
      float row = uRow
        + sin(x * 13.0 + uTime * 2.1) * 0.006
        + sin(x * 29.0 - uTime * 3.4) * 0.003
        + (vnoise(vec2(x * 7.0, uTime * 0.7)) - 0.5) * 0.012;
      float below = smoothstep(row + uTexel.y, row - uTexel.y, vUv.y);

      vec3 col = base.rgb;
      if (below > 0.0) {
        vec2 off = vec2(
          vnoise(vUv * vec2(8.0, 5.0) + uTime * 0.6) - 0.5,
          vnoise(vUv * vec2(6.0, 9.0) - uTime * 0.5) - 0.5
        ) * vec2(0.03, 0.03 * uAspect);
        vec2 p = vUv + off;
        vec2 t = uTexel * 2.0;
        vec3 under = (texture2D(tDiffuse, p).rgb * 2.0
          + texture2D(tDiffuse, p + vec2(t.x, 0.0)).rgb
          + texture2D(tDiffuse, p - vec2(t.x, 0.0)).rgb
          + texture2D(tDiffuse, p + vec2(0.0, t.y)).rgb
          + texture2D(tDiffuse, p - vec2(0.0, t.y)).rgb) / 6.0;
        under = mix(under, uTint, 0.5);
        col = mix(col, under, below * smoothstep(0.0, 0.35, uMix));
      }

      // The meniscus: a thin bright line with a soft glow.
      float d = abs(vUv.y - row) / uTexel.y;
      col += vec3(0.7, 0.8, 0.9) * (smoothstep(1.6, 0.0, d) * 0.7 + smoothstep(16.0, 0.0, d) * 0.12) * smoothstep(0.0, 0.35, uMix);
      gl_FragColor = vec4(col, base.a);
    }
  `,
};

export function createWaterLinePass() {
  const pass = new ShaderPass(WaterLineShader);
  pass.enabled = false;
  return pass;
}
