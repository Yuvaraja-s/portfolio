import * as THREE from "three";
import { fadeFor, strokeSteps, VISOR } from "./visor";

/**
 * The liquid behind "lift the visor": a screen-space mask, ping-ponged on the GPU.
 * r = how open the shell is, gb = the drag velocity the pointer left behind.
 * Each step advects the field along a slow curl-noise swirl plus that drag
 * (the smoky edge), fades it, and stamps the pointer's stroke into it.
 */
const SIM = /* glsl */ `
precision highp float;
uniform sampler2D prev;
uniform float fade, time, dt, aspect, radius, strength, swirl;
uniform vec2 a, b, vel;
varying vec2 vUv;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) { return noise(p) * 0.6 + noise(p * 2.3 + 7.1) * 0.3 + noise(p * 5.1 - 3.7) * 0.1; }
vec2 curl(vec2 p) {
  float e = 0.05;
  float dx = fbm(p + vec2(e, 0)) - fbm(p - vec2(e, 0));
  float dy = fbm(p + vec2(0, e)) - fbm(p - vec2(0, e));
  return vec2(dy, -dx) / (2.0 * e);
}
float seg(vec2 p, vec2 s, vec2 t) {
  vec2 st = t - s;
  float h = clamp(dot(p - s, st) / max(dot(st, st), 1e-6), 0.0, 1.0);
  return length(p - s - st * h);
}

void main() {
  vec2 asp = vec2(aspect, 1.0);
  vec4 here = texture2D(prev, vUv);
  vec2 flow = curl(vUv * asp * 3.0 + time * 0.12) * 0.05 * swirl + here.gb;
  vec4 p = texture2D(prev, vUv - flow * dt / asp);
  float m = p.r * fade;
  vec2 v = p.gb * pow(fade, 3.0);
  float d = seg(vUv * asp, a * asp, b * asp);
  // a ragged brush: its edge wobbles with noise so the opening is never a clean circle
  float r = radius * (0.75 + 0.5 * fbm(vUv * asp * 9.0 + time * 0.7));
  float s = exp(-(d * d) / (r * r)) * strength;
  m = 1.0 - (1.0 - m) * (1.0 - s);
  v += vel * s * swirl;
  gl_FragColor = vec4(clamp(m, 0.0, 1.0), clamp(v, -0.5, 0.5), 1.0);
}`;

const QUAD_VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

export class VisorFluid {
  readonly reduced: boolean;
  private targets: [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget];
  private scene = new THREE.Scene();
  private camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private material: THREE.ShaderMaterial;
  private quad: THREE.Mesh;
  private last: [number, number] | null = null;
  private pending: { a: [number, number]; b: [number, number]; vel: [number, number] }[] = [];
  /** Seconds the mask has had something in it; 0 when fully shut (then the steps can stop). */
  private live = 0;
  private t = 0;
  /** Debug: pause the fading, for still checks. */
  hold = false;

  constructor(reduced: boolean, width = 256) {
    this.reduced = reduced;
    const opts: THREE.RenderTargetOptions = {
      type: THREE.HalfFloatType,
      format: THREE.RGBAFormat,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
    };
    this.targets = [new THREE.WebGLRenderTarget(width, width, opts), new THREE.WebGLRenderTarget(width, width, opts)];
    this.material = new THREE.ShaderMaterial({
      vertexShader: QUAD_VERT,
      fragmentShader: SIM,
      uniforms: {
        prev: { value: null },
        fade: { value: 1 },
        time: { value: 0 },
        dt: { value: 0 },
        aspect: { value: 1 },
        radius: { value: VISOR.radius },
        strength: { value: 0 },
        swirl: { value: reduced ? 0 : 1 },
        a: { value: new THREE.Vector2() },
        b: { value: new THREE.Vector2() },
        vel: { value: new THREE.Vector2() },
      },
      depthTest: false,
      depthWrite: false,
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material);
    this.scene.add(this.quad);
  }

  /** The mask to sample this frame (screen uv, y up). */
  get texture(): THREE.Texture {
    return this.targets[0].texture;
  }

  /** True while there is anything to draw or flow. */
  get active(): boolean {
    return this.live > 0 || this.pending.length > 0;
  }

  /** The pointer moved to uv (0..1, y up); dt seconds since the last move. */
  move(uv: [number, number], aspect: number): void {
    const prev = this.last ?? uv;
    this.last = uv;
    const vel: [number, number] = [(uv[0] - prev[0]) * aspect * 4, (uv[1] - prev[1]) * 4];
    this.pending.push({ a: prev, b: uv, vel });
    if (this.pending.length > 48) this.pending.splice(0, this.pending.length - 48);
  }

  /** The pointer left (or the chapter changed): the next move starts a new stroke. */
  lift(): void {
    this.last = null;
  }

  /** Advance the liquid by dt seconds. */
  step(gl: THREE.WebGLRenderer, dt: number, aspect: number): void {
    if (!this.active) return;
    this.t += dt;
    const u = this.material.uniforms;
    u.aspect.value = aspect;
    u.time.value = this.t;
    const strokes = this.pending.splice(0);
    const passes: { a: [number, number]; b: [number, number]; vel: [number, number]; s: number }[] = [];
    for (const k of strokes) {
      const n = strokeSteps([k.a[0] * aspect, k.a[1]], [k.b[0] * aspect, k.b[1]], VISOR.radius);
      // long strokes are split so each pass stamps a short segment
      for (let i = 0; i < n; i += 4) {
        const f0 = i / n;
        const f1 = Math.min(1, (i + 4) / n);
        const lerp = (f: number): [number, number] => [k.a[0] + (k.b[0] - k.a[0]) * f, k.a[1] + (k.b[1] - k.a[1]) * f];
        passes.push({ a: lerp(f0), b: lerp(f1), vel: k.vel, s: this.reduced ? 0.55 : 0.9 });
      }
    }
    if (!passes.length) passes.push({ a: [-9, -9], b: [-9, -9], vel: [0, 0], s: 0 });
    const prevTarget = gl.getRenderTarget();
    passes.forEach((p, i) => {
      u.fade.value = i === 0 && !this.hold ? fadeFor(dt, this.reduced) : 1;
      u.dt.value = i === 0 ? Math.min(dt, 0.1) : 0;
      u.a.value.set(p.a[0], p.a[1]);
      u.b.value.set(p.b[0], p.b[1]);
      u.vel.value.set(p.vel[0], p.vel[1]);
      u.strength.value = p.s;
      u.prev.value = this.targets[0].texture;
      gl.setRenderTarget(this.targets[1]);
      gl.render(this.scene, this.camera);
      this.targets.reverse();
    });
    gl.setRenderTarget(prevTarget);
    this.live = strokes.length || this.hold ? 1.6 : Math.max(0, this.live - dt);
    if (this.live === 0) this.clear(gl);
  }

  /** Empty the mask at once. */
  clear(gl: THREE.WebGLRenderer): void {
    const prevTarget = gl.getRenderTarget();
    const c = new THREE.Color();
    gl.getClearColor(c);
    const alpha = gl.getClearAlpha();
    gl.setClearColor(0x000000, 0);
    for (const t of this.targets) {
      gl.setRenderTarget(t);
      gl.clear(true, false, false);
    }
    gl.setClearColor(c, alpha);
    gl.setRenderTarget(prevTarget);
    this.pending.length = 0;
    this.live = 0;
  }

  /** Debug readout: the mask at uv (reads back from the GPU; checks only). */
  probe(gl: THREE.WebGLRenderer, uv: [number, number]): number[] {
    const t = this.targets[0];
    const px = new Uint16Array(4);
    gl.readRenderTargetPixels(t, Math.floor(uv[0] * t.width), Math.floor(uv[1] * t.height), 1, 1, px);
    return Array.from(px, (h) => Math.round(THREE.DataUtils.fromHalfFloat(h) * 100) / 100);
  }

  dispose(): void {
    this.targets.forEach((t) => t.dispose());
    this.material.dispose();
    this.quad.geometry.dispose();
  }
}
