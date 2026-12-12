import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { world } from "../../lib/world";
import { isOff } from "../../lib/testSwitches";
import { sense } from "../../components/hud/useSpiderSense";

/*
 * The city's post effects all work on the finished frame (display colours),
 * never through a linear render target: the custom sky, cloud and rain
 * shaders write display colours, and a linear composer would convert them
 * again and shift the picture. Each effect copies the frame, works at half
 * resolution where it can, and draws its result back over the screen.
 *
 *   scene → depth of field (high tier: the city softens away from the hero)
 *         → glow (bright windows, neon, beacons, webs, the portal bloom; flares with lightning)
 *         → sixth sense (a red ripple from the hero's head, while it is up)
 */

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

/** Keeps the bright parts of the frame (display luminance above ~0.62), as a soft knee. */
const brightShader = /* glsl */ `
  uniform sampler2D frame;
  varying vec2 vUv;
  void main() {
    vec3 c = texture2D(frame, vUv).rgb;
    float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    // Saturated reds (neon, the portal, beacons) count as bright too.
    float red = max(c.r - max(c.g, c.b), 0.0);
    float k = smoothstep(0.62, 0.95, l) + smoothstep(0.35, 0.7, red) * 0.8;
    gl_FragColor = vec4(c * min(k, 1.0), 1.0);
  }`;

/** Copies the frame as it is (the depth of field's source). */
const copyShader = /* glsl */ `
  uniform sampler2D frame;
  varying vec2 vUv;
  void main() { gl_FragColor = vec4(texture2D(frame, vUv).rgb, 1.0); }`;

/** A 9-tap Gaussian along one axis. */
const blurShader = /* glsl */ `
  uniform sampler2D frame;
  uniform vec2 step;
  varying vec2 vUv;
  void main() {
    vec3 c = texture2D(frame, vUv).rgb * 0.2270270270;
    c += (texture2D(frame, vUv + step * 1.3846153846).rgb + texture2D(frame, vUv - step * 1.3846153846).rgb) * 0.3162162162;
    c += (texture2D(frame, vUv + step * 3.2307692308).rgb + texture2D(frame, vUv - step * 3.2307692308).rgb) * 0.0702702703;
    gl_FragColor = vec4(c, 1.0);
  }`;

/** Adds the glow over the screen (additive blending). */
const glowShader = /* glsl */ `
  uniform sampler2D frame;
  uniform float amount;
  uniform float keepAlpha;
  varying vec2 vUv;
  void main() {
    vec3 g = texture2D(frame, vUv).rgb * amount;
    // Over the pictures the canvas is transparent: the glow adds its own coverage.
    gl_FragColor = vec4(g, keepAlpha > 0.5 ? clamp(max(g.r, max(g.g, g.b)), 0.0, 1.0) : 1.0);
  }`;

/** Lays the blurred city over the screen away from the hero (normal blending, alpha = how far out of focus). */
const focusShader = /* glsl */ `
  uniform sampler2D frame;
  uniform vec2 center;
  uniform float aspect;
  uniform float amount;
  varying vec2 vUv;
  void main() {
    vec2 d = vUv - center;
    float r = length(vec2(d.x * aspect, d.y));
    float a = smoothstep(0.16, 0.62, r) * amount;
    gl_FragColor = vec4(texture2D(frame, vUv).rgb, a);
  }`;

/** The sixth sense: rings running out from the hero's head, a red edge closing in (strength = world.sense). */
const senseShader = /* glsl */ `
  uniform sampler2D frame;
  uniform float strength;
  uniform vec2 center;
  uniform float aspect;
  uniform float time;
  uniform float keepAlpha;
  varying vec2 vUv;
  void main() {
    vec2 d = vUv - center;
    float r = length(vec2(d.x * aspect, d.y));
    vec2 dir = r > 1e-4 ? d / r : vec2(0.0);
    float ring = sin(r * 38.0 - time * 7.0) * exp(-r * 2.6);
    vec2 uv = vUv - dir * ring * 0.012 * strength;
    float split = 0.004 * strength * (0.4 + 0.6 * abs(ring));
    vec3 c;
    c.r = texture2D(frame, uv - dir * split).r;
    c.g = texture2D(frame, uv).g;
    c.b = texture2D(frame, uv + dir * split).b;
    vec2 e = abs(vUv - 0.5) * 2.0;
    float edge = smoothstep(0.55, 1.15, max(e.x, e.y) * 0.6 + length(e) * 0.4);
    c = mix(c, c * vec3(1.3, 0.4, 0.42) + vec3(0.22, 0.0, 0.02), edge * strength);
    c += vec3(0.3, 0.02, 0.04) * max(ring, 0.0) * strength;
    float a = keepAlpha > 0.5 ? max(texture2D(frame, uv).a, edge * strength) : 1.0;
    gl_FragColor = vec4(c, a);
  }`;

type Pass = THREE.ShaderMaterial;
const pass = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>, blending: THREE.Blending = THREE.NoBlending): Pass =>
  new THREE.ShaderMaterial({ uniforms: { frame: { value: null }, ...uniforms }, vertexShader, fragmentShader, depthTest: false, depthWrite: false, toneMapped: false, transparent: blending !== THREE.NoBlending, blending });

export type PostFXOptions = {
  /** Glow on bright things. */
  bloom: boolean;
  /** Depth of field on the hero (high tier). */
  dof: boolean;
  /** Fewer blur passes (low tier). */
  lite: boolean;
  /** The canvas is transparent over the chapter pictures: keep its alpha through every pass. */
  media?: boolean;
};

/** Live readouts for the browser checks. */
export const postfx = { bloom: false, dof: 0, glow: 0 };

/**
 * Takes over the city's rendering: the scene, then the post effects above
 * drawn back over it. With ?off=fx only the scene and the sixth sense.
 */
export default function PostFX({ bloom, dof, lite, media = false }: PostFXOptions) {
  const gl = useThree((st) => st.gl);
  const scene = useThree((st) => st.scene);
  const camera = useThree((st) => st.camera);

  const fx = useMemo(() => {
    const target = () => new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false, type: THREE.UnsignedByteType });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    quad.frustumCulled = false;
    const overlay = new THREE.Scene();
    overlay.add(quad);
    return {
      quad,
      overlay,
      view: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
      size: new THREE.Vector2(),
      origin: new THREE.Vector2(),
      frame: null as THREE.FramebufferTexture | null,
      a: target(),
      b: target(),
      c: target(),
      bright: pass(brightShader, {}),
      copy: pass(copyShader, {}),
      blur: pass(blurShader, { step: { value: new THREE.Vector2() } }),
      glow: (() => {
        const m = pass(glowShader, { amount: { value: 0 }, keepAlpha: { value: media ? 1 : 0 } }, media ? THREE.CustomBlending : THREE.AdditiveBlending);
        if (media) {
          m.blendSrc = m.blendDst = m.blendSrcAlpha = m.blendDstAlpha = THREE.OneFactor;
        }
        return m;
      })(),
      focus: pass(focusShader, { center: { value: new THREE.Vector2(0.5, 0.5) }, aspect: { value: 1 }, amount: { value: 0 } }, THREE.NormalBlending),
      sense: pass(senseShader, { strength: { value: 0 }, center: { value: new THREE.Vector2(0.5, 0.5) }, aspect: { value: 1 }, time: { value: 0 }, keepAlpha: { value: media ? 1 : 0 } }),
      dofK: 0,
    };
  }, [media]);

  useEffect(() => () => {
    fx.frame?.dispose();
    for (const t of [fx.a, fx.b, fx.c]) t.dispose();
    for (const m of [fx.bright, fx.copy, fx.blur, fx.glow, fx.focus, fx.sense]) m.dispose();
    fx.quad.geometry.dispose();
  }, [fx]);

  const fxOff = isOff("fx");

  useFrame(({ clock }, dt) => {
    gl.render(scene, camera);
    const s = world.scene;
    const heroOn = !!s && s.set === 0 && s.hero !== "hidden" && sense.ndc.on;
    // The depth of field eases in while the hero is on screen, and out while you read.
    const dofTarget = !fxOff && dof && !media && heroOn ? 1 - 0.6 * world.reading : 0;
    fx.dofK += (dofTarget - fx.dofK) * (1 - Math.pow(0.9, Math.min(dt, 0.5) * 60));
    const glowOn = !fxOff && bloom;
    postfx.bloom = glowOn;
    postfx.dof = fx.dofK;
    if (!glowOn && fx.dofK < 0.01 && world.sense <= 0.002) return;

    gl.getDrawingBufferSize(fx.size);
    const w = Math.max(1, Math.floor(fx.size.x / 2)), h = Math.max(1, Math.floor(fx.size.y / 2));
    if (!fx.frame || fx.frame.image.width !== fx.size.x || fx.frame.image.height !== fx.size.y) {
      fx.frame?.dispose();
      fx.frame = new THREE.FramebufferTexture(fx.size.x, fx.size.y);
      fx.frame.minFilter = fx.frame.magFilter = THREE.LinearFilter;
    }
    if (fx.a.width !== w || fx.a.height !== h) for (const t of [fx.a, fx.b, fx.c]) t.setSize(w, h);

    const draw = (m: Pass, to: THREE.WebGLRenderTarget | null) => {
      fx.quad.material = m;
      gl.setRenderTarget(to);
      gl.render(fx.overlay, fx.view);
    };
    const blur = (src: THREE.WebGLRenderTarget, tmp: THREE.WebGLRenderTarget, passes: number) => {
      for (let i = 0; i < passes; i++) {
        const spread = 1 + i;
        fx.blur.uniforms.frame.value = src.texture;
        fx.blur.uniforms.step.value.set(spread / w, 0);
        draw(fx.blur, tmp);
        fx.blur.uniforms.frame.value = tmp.texture;
        fx.blur.uniforms.step.value.set(0, spread / h);
        draw(fx.blur, src);
      }
    };
    const autoClear = gl.autoClear;
    const center = (v: THREE.Vector2) => v.set(sense.ndc.x * 0.5 + 0.5, sense.ndc.y * 0.5 + 0.5);
    const aspect = fx.size.x / Math.max(1, fx.size.y);

    if (glowOn || fx.dofK >= 0.01) {
      gl.copyFramebufferToTexture(fx.frame, fx.origin);
      // Depth of field: the blurred city over the screen, clear round the hero.
      if (fx.dofK >= 0.01) {
        fx.copy.uniforms.frame.value = fx.frame;
        draw(fx.copy, fx.c);
        blur(fx.c, fx.b, 2);
        fx.focus.uniforms.frame.value = fx.c.texture;
        center(fx.focus.uniforms.center.value);
        fx.focus.uniforms.aspect.value = aspect;
        fx.focus.uniforms.amount.value = 0.85 * fx.dofK;
        gl.autoClear = false;
        draw(fx.focus, null);
        gl.autoClear = autoClear;
      }
      // Glow: the bright parts, blurred, added back; lightning flares it, reading calms it.
      if (glowOn) {
        fx.bright.uniforms.frame.value = fx.frame;
        draw(fx.bright, fx.a);
        blur(fx.a, fx.b, lite ? 1 : 3);
        const amount = (0.85 + world.flash * 0.6) * (1 - 0.35 * world.reading);
        postfx.glow = amount;
        fx.glow.uniforms.frame.value = fx.a.texture;
        fx.glow.uniforms.amount.value = amount;
        gl.autoClear = false;
        draw(fx.glow, null);
        gl.autoClear = autoClear;
      }
    }

    // The sixth sense, over everything else.
    if (world.sense > 0.002) {
      gl.copyFramebufferToTexture(fx.frame, fx.origin);
      const u = fx.sense.uniforms;
      u.frame.value = fx.frame;
      u.strength.value = world.sense;
      u.time.value = clock.elapsedTime;
      u.aspect.value = aspect;
      center(u.center.value);
      gl.autoClear = false;
      draw(fx.sense, null);
      gl.autoClear = autoClear;
    }
    gl.setRenderTarget(null);
  }, 1);

  return null;
}
