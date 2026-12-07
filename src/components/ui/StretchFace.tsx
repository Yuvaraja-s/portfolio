import { useEffect, useRef, useState } from "react";

/**
 * Stretchable portrait: grab the photo and pull the face like taffy.
 *
 * The photo is drawn as a dense WebGL2 grid in image-UV space. Each grab
 * (up to four pointers) drags the vertices around its anchor by a gaussian of
 * their rest distance, so a long pull draws the skin out into a tapering tube.
 * Let go and a damped spring snaps it back with a rubbery wobble; a quick tap
 * jiggles the whole face. The longer it is pulled, the more the face flushes
 * and the patience meter drains.
 */

const GRID = 96;
const SLOTS = 4;
const SIGMA = 0.075; // grab falloff, in image UV
const SPRING = 260;
const DAMPING = 11;

/** Landmarks in image UV (v from the top), measured on public/profile.jpg. */
const RIG = {
  face: { x: 0.53, y: 0.4, rx: 0.17, ry: 0.22 },
  cheeks: [
    { x: 0.43, y: 0.43 },
    { x: 0.64, y: 0.43 },
  ],
  nose: { x: 0.57, y: 0.4, r: 0.04 },
  hairLine: 0.24,
  ears: { left: 0.33, right: 0.71 },
};

export type FaceMood = { label: string; patience: number; pulls: number };

const RELEASE_MOODS = ["goofy", "unbothered", "smug", "plotting revenge", "pretending that didn't happen", "cackling"];

function moodFor(u: number, v: number) {
  if (v < RIG.hairLine || u < RIG.ears.left || u > RIG.ears.right) return "OW";
  if (v > 0.36 && v < 0.5 && Math.abs(u - RIG.nose.x) > 0.05) return "pinched";
  return "being squeezed";
}

const vert = `#version 300 es
in vec2 aUv;
uniform vec4 uGrab[${SLOTS}];
uniform vec2 uSize;
out vec2 vUv;
out float vStretch;
void main() {
  vec2 p = aUv * uSize;
  float s = 0.0;
  // Vertices on the frame edge stay pinned, so pulls never tear the border.
  float edge = smoothstep(0.0, 0.07, min(min(aUv.x, 1.0 - aUv.x), min(aUv.y, 1.0 - aUv.y)));
  for (int i = 0; i < ${SLOTS}; i++) {
    vec2 d = aUv - uGrab[i].xy;
    float len = length(uGrab[i].zw) / uSize.x;
    float sig = ${SIGMA} * (1.0 + 0.35 * len);
    float w = exp(-dot(d, d) / (2.0 * sig * sig)) * edge;
    p += uGrab[i].zw * w;
    s += w * len;
  }
  vUv = aUv;
  vStretch = s;
  vec2 c = p / uSize * 2.0 - 1.0;
  gl_Position = vec4(c.x, -c.y, 0.0, 1.0);
}`;

const frag = `#version 300 es
precision highp float;
in vec2 vUv;
in float vStretch;
uniform sampler2D uTex;
uniform float uFlush;
uniform vec4 uCheeks;
uniform vec4 uFace;
uniform vec3 uNose;
out vec4 outColor;
float blob(vec2 p, vec2 c, float r) { vec2 d = p - c; return exp(-dot(d, d) / (2.0 * r * r)); }
void main() {
  vec3 rgb = texture(uTex, vUv).rgb;
  // Flush: cheeks and nose first, then the whole face, only on skin-like pixels.
  float skin = smoothstep(0.06, 0.2, rgb.r - rgb.b);
  float blush = blob(vUv, uCheeks.xy, 0.05) + blob(vUv, uCheeks.zw, 0.05) + 0.8 * blob(vUv, uNose.xy, uNose.z);
  vec2 e = (vUv - uFace.xy) / uFace.zw;
  float face = 1.0 - smoothstep(0.55, 1.05, length(e));
  float m = blush * smoothstep(0.0, 0.5, uFlush) + face * smoothstep(0.4, 1.0, uFlush) * 0.85;
  m += clamp(vStretch * 0.6, 0.0, 0.4) * face;
  m = clamp(m, 0.0, 1.0) * skin;
  rgb *= mix(vec3(1.0), vec3(1.1, 0.6, 0.56), m);
  outColor = vec4(rgb, 1.0);
}`;

type Slot = { pointer: number | null; ax: number; ay: number; ox: number; oy: number; vx: number; vy: number; tx: number; ty: number; live: boolean };

function compile(gl: WebGL2RenderingContext) {
  const prog = gl.createProgram()!;
  for (const [type, src] of [
    [gl.VERTEX_SHADER, vert],
    [gl.FRAGMENT_SHADER, frag],
  ] as const) {
    const sh = gl.createShader(type)!;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) ?? "shader");
    gl.attachShader(prog, sh);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error("link");
  return prog;
}

class StretchEngine {
  flush = 0;
  private gl: WebGL2RenderingContext;
  private prog: WebGLProgram;
  private u: Record<string, WebGLUniformLocation | null>;
  private vao: WebGLVertexArrayObject;
  private count: number;
  private size = { w: 1, h: 1 };
  private slots: Slot[] = Array.from({ length: SLOTS }, () => ({ pointer: null, ax: 0, ay: 0, ox: 0, oy: 0, vx: 0, vy: 0, tx: 0, ty: 0, live: false }));
  private raf = 0;
  private last = 0;
  private lastHeld = 0;

  constructor(private canvas: HTMLCanvasElement, img: HTMLImageElement) {
    const gl = canvas.getContext("webgl2", { antialias: true, alpha: false });
    if (!gl) throw new Error("webgl2");
    this.gl = gl;
    this.prog = compile(gl);
    this.u = Object.fromEntries(
      ["uGrab", "uSize", "uTex", "uFlush", "uCheeks", "uFace", "uNose"].map((n) => [n, gl.getUniformLocation(this.prog, n)])
    );
    const n = GRID + 1;
    const uv = new Float32Array(n * n * 2);
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        uv[(y * n + x) * 2] = x / GRID;
        uv[(y * n + x) * 2 + 1] = y / GRID;
      }
    const idx = new Uint16Array(GRID * GRID * 6);
    let k = 0;
    for (let y = 0; y < GRID; y++)
      for (let x = 0; x < GRID; x++) {
        const a = y * n + x;
        idx.set([a, a + 1, a + n, a + 1, a + n + 1, a + n], k);
        k += 6;
      }
    this.count = idx.length;
    this.vao = gl.createVertexArray()!;
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(this.prog, "aUv");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    gl.bindVertexArray(null);

    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  resize(w: number, h: number, dpr: number) {
    this.size = { w, h };
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
  }

  grab(pointer: number, u: number, v: number, px: number, py: number) {
    const free = this.slots.find((s) => !s.live) ?? this.slots.find((s) => s.pointer === null);
    if (!free) return;
    Object.assign(free, { pointer, ax: u, ay: v, ox: 0, oy: 0, vx: 0, vy: 0, live: true });
    this.drag(pointer, px, py);
  }

  drag(pointer: number, px: number, py: number) {
    const s = this.slots.find((s) => s.pointer === pointer);
    if (!s) return;
    const { w, h } = this.size;
    const tx = px - s.ax * w;
    const ty = py - s.ay * h;
    // Rubber-band: the pull gets heavier the further it goes.
    const len = Math.hypot(tx, ty);
    const max = w * 0.9;
    const k = len > 0 ? (max * Math.tanh(len / max)) / len : 0;
    s.tx = tx * k;
    s.ty = ty * k;
  }

  release(pointer: number) {
    const s = this.slots.find((s) => s.pointer === pointer);
    if (s) s.pointer = null;
  }

  poke(u: number, v: number) {
    const s = this.slots.find((s) => !s.live);
    if (!s) return;
    const w = this.size.w;
    Object.assign(s, { pointer: null, ax: u, ay: v, ox: 0, oy: 0, vx: (0.5 - u) * w * 2.2, vy: w * 0.9, live: true });
  }

  get held() {
    return this.slots.some((s) => s.pointer !== null);
  }

  get stretch() {
    return Math.max(0, ...this.slots.map((s) => (s.live ? Math.hypot(s.ox, s.oy) / this.size.w : 0)));
  }

  start() {
    if (this.raf) return;
    const tick = (t: number) => {
      this.raf = requestAnimationFrame(tick);
      const dt = Math.min((t - (this.last || t)) / 1000, 1 / 30);
      this.last = t;
      this.step(dt, t);
      this.draw();
    };
    this.raf = requestAnimationFrame(tick);
  }

  stop() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.last = 0;
  }

  private step(dt: number, now: number) {
    for (const s of this.slots) {
      if (!s.live) continue;
      if (s.pointer !== null) {
        const nx = s.ox + (s.tx - s.ox) * Math.min(1, dt * 38);
        const ny = s.oy + (s.ty - s.oy) * Math.min(1, dt * 38);
        s.vx = dt > 0 ? (nx - s.ox) / dt : 0;
        s.vy = dt > 0 ? (ny - s.oy) / dt : 0;
        s.ox = nx;
        s.oy = ny;
        continue;
      }
      const h = dt / 3;
      for (let i = 0; i < 3; i++) {
        s.vx += (-SPRING * s.ox - DAMPING * s.vx) * h;
        s.vy += (-SPRING * s.oy - DAMPING * s.vy) * h;
        s.ox += s.vx * h;
        s.oy += s.vy * h;
      }
      if (Math.hypot(s.ox, s.oy) < 0.25 && Math.hypot(s.vx, s.vy) < 6) s.live = false;
    }
    if (this.held) {
      this.lastHeld = now;
      this.flush = Math.min(1, this.flush + dt * 0.3 * Math.min(1, this.stretch / 0.4 + 0.15));
    } else if (now - this.lastHeld > 1600) {
      this.flush = Math.max(0, this.flush - dt * 0.07);
    }
  }

  private draw() {
    const gl = this.gl;
    const { face, cheeks, nose } = RIG;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0.04, 0.04, 0.05, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.prog);
    gl.uniform2f(this.u.uSize, this.size.w, this.size.h);
    const g = new Float32Array(SLOTS * 4);
    this.slots.forEach((s, i) => s.live && g.set([s.ax, s.ay, s.ox, s.oy], i * 4));
    gl.uniform4fv(this.u.uGrab, g);
    gl.uniform1f(this.u.uFlush, this.flush);
    gl.uniform4f(this.u.uCheeks, cheeks[0].x, cheeks[0].y, cheeks[1].x, cheeks[1].y);
    gl.uniform4f(this.u.uFace, face.x, face.y, face.rx, face.ry);
    gl.uniform3f(this.u.uNose, nose.x, nose.y, nose.r);
    gl.uniform1i(this.u.uTex, 0);
    gl.bindVertexArray(this.vao);
    gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_SHORT, 0);
  }

  destroy() {
    this.stop();
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}

type Props = { src: string; alt: string; className?: string; onMood?: (m: FaceMood) => void };

/**
 * The photo, made stretchable. Falls back to a plain <img> without WebGL2.
 * The engine only exists while the card is near the viewport, so it never
 * sits beside the 3D world's WebGL context longer than needed.
 */
export default function StretchFace({ src, alt, className = "", onMood }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState(false);
  const [near, setNear] = useState(false);
  const onMoodRef = useRef(onMood);
  onMoodRef.current = onMood;

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: "200px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!near) return;
    const canvas = canvasRef.current!;
    const el = wrap.current!;
    let engine: StretchEngine | null = null;
    let disposed = false;
    const cleanups: (() => void)[] = [];

    const img = new Image();
    img.decoding = "async";
    img.src = src;
    img.onload = () => {
      if (disposed) return;
      try {
        engine = new StretchEngine(canvas, img);
      } catch {
        return;
      }
      const e = engine;
      const layout = () => {
        const r = el.getBoundingClientRect();
        e.resize(el.clientWidth, el.clientHeight, Math.min(window.devicePixelRatio || 1, 2));
        return r;
      };
      layout();
      e.start();
      setLive(true);

      let label = "chill";
      let pulls = 0;
      let afterAt = 0;
      let lastRelease = "";
      let reported = "";
      const report = () => {
        const m = { label, patience: Math.round((1 - e.flush) * 100), pulls };
        const key = `${m.label}|${m.patience}|${m.pulls}`;
        if (key !== reported) {
          reported = key;
          onMoodRef.current?.(m);
        }
      };
      const downs = new Map<number, { t: number; x: number; y: number; moved: number; u: number; v: number }>();
      // Map a pointer to the card's own (untransformed) pixel space.
      const local = (ev: PointerEvent) => {
        const r = el.getBoundingClientRect();
        return { x: ((ev.clientX - r.left) / r.width) * el.clientWidth, y: ((ev.clientY - r.top) / r.height) * el.clientHeight };
      };

      const onHead = (u: number, v: number) => Math.hypot((u - RIG.face.x) / (RIG.face.rx * 1.7), (v - RIG.face.y) / (RIG.face.ry * 1.5)) < 1;
      const onDown = (ev: PointerEvent) => {
        const p = local(ev);
        const u = p.x / el.clientWidth;
        const v = p.y / el.clientHeight;
        if (ev.pointerType !== "mouse" && !onHead(u, v)) return;
        ev.preventDefault();
        el.setPointerCapture(ev.pointerId);
        e.grab(ev.pointerId, u, v, p.x, p.y);
        downs.set(ev.pointerId, { t: performance.now(), x: p.x, y: p.y, moved: 0, u, v });
        if (downs.size === 1) label = moodFor(u, v);
        el.dataset.held = "1";
        report();
      };
      const onMove = (ev: PointerEvent) => {
        const d = downs.get(ev.pointerId);
        if (!d) return;
        // Keep the card from tilting under the pull.
        ev.stopPropagation();
        const p = local(ev);
        d.moved = Math.max(d.moved, Math.hypot(p.x - d.x, p.y - d.y));
        e.drag(ev.pointerId, p.x, p.y);
      };
      const onUp = (ev: PointerEvent) => {
        const d = downs.get(ev.pointerId);
        if (!d) return;
        downs.delete(ev.pointerId);
        e.release(ev.pointerId);
        if (downs.size) return;
        el.dataset.held = "";
        const tap = performance.now() - d.t < 240 && d.moved < 8;
        if (tap) {
          e.poke(d.u, d.v);
          label = "startled";
        } else {
          pulls += 1;
          if (e.flush > 0.8) label = "seeing stars";
          else {
            const pool = RELEASE_MOODS.filter((m) => m !== lastRelease);
            label = pool[Math.floor(Math.random() * pool.length)];
          }
          lastRelease = label;
        }
        afterAt = performance.now();
        report();
      };
      // On touch, only a finger on the head pulls; anywhere else scrolls the page.
      const onTouchStart = (ev: TouchEvent) => {
        const t = ev.touches[0];
        const r = el.getBoundingClientRect();
        if (t && onHead((t.clientX - r.left) / r.width, (t.clientY - r.top) / r.height)) ev.preventDefault();
      };

      el.addEventListener("pointerdown", onDown);
      el.addEventListener("pointermove", onMove);
      el.addEventListener("pointerup", onUp);
      el.addEventListener("pointercancel", onUp);
      el.addEventListener("touchstart", onTouchStart, { passive: false });
      const timer = window.setInterval(() => {
        if (!e.held && afterAt && performance.now() - afterAt > 5000) {
          afterAt = 0;
          label = "chill";
        }
        report();
      }, 120);
      const ro = new ResizeObserver(layout);
      ro.observe(el);
      cleanups.push(() => {
        el.removeEventListener("pointerdown", onDown);
        el.removeEventListener("pointermove", onMove);
        el.removeEventListener("pointerup", onUp);
        el.removeEventListener("pointercancel", onUp);
        el.removeEventListener("touchstart", onTouchStart);
        window.clearInterval(timer);
        ro.disconnect();
        e.destroy();
      });
    };

    return () => {
      disposed = true;
      cleanups.forEach((f) => f());
      setLive(false);
    };
  }, [near, src]);

  return (
    <div
      ref={wrap}
      role="img"
      aria-label={`${alt}. Grab and stretch the face.`}
      data-cursor="Pull"
      className={`relative cursor-grab select-none data-[held='1']:cursor-grabbing ${className}`}
    >
      <img
        src={src}
        alt=""
        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${live ? "opacity-0" : "opacity-100"}`}
        loading="lazy"
        decoding="async"
        draggable={false}
      />
      <canvas ref={canvasRef} aria-hidden className={`absolute inset-0 h-full w-full ${live ? "" : "invisible"}`} />
    </div>
  );
}
