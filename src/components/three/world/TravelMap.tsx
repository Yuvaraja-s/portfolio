import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { world } from "../../../lib/world";
import { stations } from "./stations";
import { LAND_H, LAND_MASK, LAND_W } from "./landMask";

/**
 * The trip, drawn on an old paper map. A big folded map lies below the page
 * like a chart on a table; as you scroll, a dotted route is inked in from
 * city to city, a little plane flies each leg, a passport stamp lands at
 * every stop and that city's landmark pops up. A compass tracks the heading.
 */

/* ------------------------------- layout ------------------------------- */

const MAP_W = 160; // the whole world, in scene units (equirectangular)
const MAP_H = 80;
const COPIES = 3; // tiled side by side so the round-the-world route never runs off the edge
const UNIT = MAP_W / 360; // scene units per degree

/** Longitudes unwrapped so the route always takes the short way (it ends up going west round the world). */
const LONS = stations.reduce<number[]>((acc, s, i) => {
  if (i === 0) return [s.city.lon];
  const prev = acc[i - 1];
  let lon = s.city.lon;
  while (lon - prev > 180) lon -= 360;
  while (lon - prev < -180) lon += 360;
  return [...acc, lon];
}, []);
const CITY_XY = stations.map((s, i) => new THREE.Vector2(LONS[i] * UNIT, s.city.lat * UNIT));
const LEGS = stations.length - 1;

const tri = (u: number) => Math.abs(u - Math.floor(u) - 0.5) * 2;
/** Height of the paper: fold ridges every panel plus a soft crumple. Shared by everything lying on it. */
function paperZ(x: number, y: number) {
  return 0.5 * tri(x / 40) + 0.35 * tri(y / 40 + 0.5) + 0.18 * Math.sin(x * 0.11 + y * 0.07) + 0.12 * Math.sin(y * 0.19 - x * 0.05);
}

/** A leg of the route: a gentle arc bulging north, like great circles on a flat map. */
function legPoint(i: number, t: number, out = new THREE.Vector3()) {
  const a = CITY_XY[i];
  const b = CITY_XY[Math.min(i + 1, stations.length - 1)];
  const len = a.distanceTo(b);
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2 + Math.min(len * 0.22, 9);
  const u = 1 - t;
  const x = u * u * a.x + 2 * u * t * mx + t * t * b.x;
  const y = u * u * a.y + 2 * u * t * my + t * t * b.y;
  return out.set(x, y, paperZ(x, y));
}

/* ------------------------------ the paper ------------------------------ */

const INK = "#3a8871"; // night chart: emerald ink on near-black paper
const LAND = "#081310";
const PAPER = "#030806";

function landCanvas(w: number, h: number) {
  // 1° mask -> smooth, crisp coastline: upscale with smoothing, then threshold.
  const mask = Uint8Array.from(atob(LAND_MASK), (c) => c.charCodeAt(0));
  const small = document.createElement("canvas");
  small.width = LAND_W;
  small.height = LAND_H;
  const sc = small.getContext("2d")!;
  sc.fillStyle = "#fff";
  for (let i = 0; i < LAND_W * LAND_H; i++) if ((mask[i >> 3] >> (i & 7)) & 1) sc.fillRect(i % LAND_W, Math.floor(i / LAND_W), 1, 1);
  const mid = document.createElement("canvas");
  mid.width = LAND_W * 4;
  mid.height = LAND_H * 4;
  const mc = mid.getContext("2d")!;
  mc.imageSmoothingEnabled = true;
  mc.filter = "blur(2.5px)";
  mc.drawImage(small, 0, 0, mid.width, mid.height);
  const img = mc.getImageData(0, 0, mid.width, mid.height);
  for (let p = 3; p < img.data.length; p += 4) img.data[p] = img.data[p] > 110 ? 255 : 0;
  mc.putImageData(img, 0, 0);
  const out = document.createElement("canvas");
  out.width = w;
  out.height = h;
  const oc = out.getContext("2d")!;
  oc.imageSmoothingEnabled = true;
  oc.drawImage(mid, 0, 0, w, h);
  return out;
}

function tinted(src: HTMLCanvasElement, color: string, hatch = false) {
  const c = document.createElement("canvas");
  c.width = src.width;
  c.height = src.height;
  const x = c.getContext("2d")!;
  x.drawImage(src, 0, 0);
  x.globalCompositeOperation = "source-in";
  x.fillStyle = color;
  x.fillRect(0, 0, c.width, c.height);
  if (hatch) {
    // Engraved-style diagonal hatching over the land.
    x.globalCompositeOperation = "source-atop";
    x.strokeStyle = "rgba(21,193,136,0.14)";
    x.lineWidth = c.width / 2048;
    const step = c.width / 340;
    for (let d = -c.height; d < c.width; d += step) {
      x.beginPath();
      x.moveTo(d, 0);
      x.lineTo(d + c.height, c.height);
      x.stroke();
    }
  }
  return c;
}

function paperTexture(w: number, h: number, maxAniso: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const x = c.getContext("2d")!;
  const k = w / 4096;

  // Aged paper: dark base, warm blotches, fine grain.
  x.fillStyle = PAPER;
  x.fillRect(0, 0, w, h);
  for (let i = 0; i < 70; i++) {
    const px = Math.random() * w;
    const py = Math.random() * h;
    const r = (120 + Math.random() * 520) * k;
    const g = x.createRadialGradient(px, py, 0, px, py, r);
    const warm = Math.random() < 0.5;
    g.addColorStop(0, warm ? "rgba(27,66,54,0.16)" : "rgba(0,0,0,0.3)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = g;
    x.fillRect(px - r, py - r, r * 2, r * 2);
  }
  for (let i = 0; i < 26000 * k * k * 4; i++) {
    x.fillStyle = Math.random() < 0.5 ? "rgba(203,242,224,0.025)" : "rgba(0,0,0,0.12)";
    x.fillRect(Math.random() * w, Math.random() * h, 2 * k, 2 * k);
  }

  // Land with an inked coastline (drawn as a ring of offset copies beneath the fill).
  const land = landCanvas(w, h);
  const coast = tinted(land, INK);
  const fill = tinted(land, LAND, true);
  const o = 2.2 * k;
  for (let a = 0; a < 8; a++) x.drawImage(coast, Math.cos((a / 8) * Math.PI * 2) * o, Math.sin((a / 8) * Math.PI * 2) * o);
  x.drawImage(fill, 0, 0);

  // Graticule every 15°, finer dashes; equator and tropics a little stronger.
  x.strokeStyle = "rgba(21,193,136,0.11)";
  x.lineWidth = 2 * k;
  x.setLineDash([10 * k, 8 * k]);
  for (let lon = 0; lon <= 360; lon += 15) {
    const px = (lon / 360) * w;
    x.beginPath();
    x.moveTo(px, 0);
    x.lineTo(px, h);
    x.stroke();
  }
  for (let lat = -75; lat <= 75; lat += 15) {
    const py = ((90 - lat) / 180) * h;
    x.strokeStyle = lat === 0 ? "rgba(21,193,136,0.2)" : "rgba(21,193,136,0.11)";
    x.beginPath();
    x.moveTo(0, py);
    x.lineTo(w, py);
    x.stroke();
  }
  x.setLineDash([]);

  // Old-map ocean names.
  x.fillStyle = "rgba(21,193,136,0.28)";
  x.textAlign = "center";
  x.font = `italic ${64 * k}px Georgia, "Times New Roman", serif`;
  const label = (t: string, lon: number, lat: number, rot = 0) => {
    x.save();
    x.translate(((lon + 180) / 360) * w, ((90 - lat) / 180) * h);
    x.rotate(rot);
    x.fillText(t, 0, 0);
    x.restore();
  };
  label("Oceanus  Atlanticus", -38, 22, -0.12);
  label("Mare  Pacificum", -150, 5, 0.05);
  label("Mare  Pacificum", 170, 18, -0.05);
  label("Oceanus  Indicus", 78, -22, 0.08);
  x.font = `italic ${40 * k}px Georgia, "Times New Roman", serif`;
  label("Terra  Australis", 25, -72);
  label("Mare  Glaciale", 0, 76);

  // Sea monsters are out of budget; little wave marks instead.
  x.strokeStyle = "rgba(21,193,136,0.16)";
  x.lineWidth = 2.5 * k;
  const bits = Uint8Array.from(atob(LAND_MASK), (ch) => ch.charCodeAt(0));
  for (let i = 0; i < 220; i++) {
    const px = Math.random() * w;
    const py = Math.random() * h;
    // Skip land (and its coast) using the same 1° mask.
    let wet = true;
    for (const [ox, oy] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]]) {
      const cx = Math.min(LAND_W - 1, Math.max(0, Math.floor((px / w) * LAND_W) + ox));
      const cy = Math.min(LAND_H - 1, Math.max(0, Math.floor((py / h) * LAND_H) + oy));
      const idx = cy * LAND_W + cx;
      if ((bits[idx >> 3] >> (idx & 7)) & 1) wet = false;
    }
    if (!wet) continue;
    const s = 16 * k;
    x.beginPath();
    x.moveTo(px - s, py);
    x.quadraticCurveTo(px - s / 2, py - s * 0.6, px, py);
    x.quadraticCurveTo(px + s / 2, py + s * 0.6, px + s, py);
    x.stroke();
  }

  // Top and bottom border bands (the sides tile, so no side borders).
  x.strokeStyle = "rgba(21,193,136,0.32)";
  x.lineWidth = 6 * k;
  for (const yy of [40 * k, h - 40 * k]) {
    x.beginPath();
    x.moveTo(0, yy);
    x.lineTo(w, yy);
    x.stroke();
  }
  x.lineWidth = 2 * k;
  for (const yy of [60 * k, h - 60 * k]) {
    x.beginPath();
    x.moveTo(0, yy);
    x.lineTo(w, yy);
    x.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(COPIES, 1);
  tex.anisotropy = maxAniso;
  return tex;
}

function paperGeometry() {
  const g = new THREE.PlaneGeometry(MAP_W * COPIES, MAP_H, 240, 40);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) p.setZ(i, paperZ(p.getX(i), p.getY(i)));
  g.computeVertexNormals();
  return g;
}

/* -------------------------------- route -------------------------------- */

function routeGeometry() {
  const pos: number[] = [];
  const at: number[] = [];
  const v = new THREE.Vector3();
  for (let i = 0; i < LEGS; i++) {
    const len = CITY_XY[i].distanceTo(CITY_XY[i + 1]) * 1.15;
    const n = Math.max(6, Math.ceil(len / 0.75));
    for (let j = 0; j < n; j++) {
      const t = j / n;
      legPoint(i, t, v);
      pos.push(v.x, v.y, v.z + 0.06);
      at.push(i + t);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("aAt", new THREE.Float32BufferAttribute(at, 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
  return g;
}

const routeVertex = /* glsl */ `
  attribute float aAt;
  uniform float uProgress;
  uniform float uPx;
  varying float vDrawn;
  varying float vFresh;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    vDrawn = step(aAt, uProgress);
    vFresh = smoothstep(0.35, 0.0, uProgress - aAt) * vDrawn; // the dots just inked glow brighter
    gl_PointSize = uPx * (vDrawn > 0.5 ? 9.0 : 6.0) * (20.0 / -mv.z);
  }
`;
const routeFragment = /* glsl */ `
  uniform float uDim;
  varying float vDrawn;
  varying float vFresh;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.3, d);
    vec3 ink = mix(vec3(0.18, 0.82, 0.62), vec3(0.62, 0.96, 0.82), vFresh);
    vec3 col = vDrawn > 0.5 ? ink : vec3(0.42, 0.66, 0.58);
    float alpha = vDrawn > 0.5 ? 0.95 : 0.22;
    gl_FragColor = vec4(col * (1.0 + vFresh), a * alpha * uDim);
  }
`;

/* -------------------------------- stamps -------------------------------- */

const STAMP_INKS = ["#d44684", "#15c188", "#52e0cd", "#15c188"];

function stampTexture(city: string, caption: string, index: number) {
  const s = 256;
  const c = document.createElement("canvas");
  c.width = c.height = s;
  const x = c.getContext("2d")!;
  const ink = STAMP_INKS[index % STAMP_INKS.length];
  x.strokeStyle = ink;
  x.fillStyle = ink;
  x.translate(s / 2, s / 2);
  const kind = index % 3;
  x.lineWidth = 7;
  if (kind === 0) {
    x.beginPath();
    x.arc(0, 0, 112, 0, Math.PI * 2);
    x.stroke();
    x.lineWidth = 3;
    x.beginPath();
    x.arc(0, 0, 96, 0, Math.PI * 2);
    x.stroke();
  } else if (kind === 1) {
    x.strokeRect(-118, -78, 236, 156);
    x.lineWidth = 3;
    x.strokeRect(-106, -66, 212, 132);
  } else {
    x.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      x[i ? "lineTo" : "moveTo"](Math.cos(a) * 116, Math.sin(a) * 116);
    }
    x.closePath();
    x.stroke();
  }
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.font = "700 20px ui-monospace, Consolas, monospace";
  x.fillText("★ ARRIVED ★", 0, -42);
  const name = city.toUpperCase();
  x.font = `800 ${name.length > 9 ? 26 : 34}px ui-monospace, Consolas, monospace`;
  x.fillText(name, 0, 2);
  x.font = "600 17px ui-monospace, Consolas, monospace";
  x.fillText(`${caption} · No.${String(index + 1).padStart(2, "0")}`, 0, 42);
  // Worn ink: knock out speckles so it reads as a real rubber stamp.
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 900; i++) {
    x.beginPath();
    x.arc(Math.random() * s, Math.random() * s, Math.random() * 2.4, 0, Math.PI * 2);
    x.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ------------------------------ landmarks ------------------------------ */

type Pts = [number, number][];
const poly = (pts: Pts) => new THREE.Shape(pts.map(([px, py]) => new THREE.Vector2(px, py)));
const rect = (x0: number, y0: number, w: number, h: number) => poly([[x0, y0], [x0 + w, y0], [x0 + w, y0 + h], [x0, y0 + h]]);

/** Silhouettes, about 1 unit tall, standing on y = 0. */
const LANDMARKS: Record<string, () => THREE.Shape[]> = {
  // Temple gopuram: stacked, narrowing tiers with a crown.
  Coimbatore: () => [
    poly([[-0.42, 0], [0.42, 0], [0.38, 0.18], [0.3, 0.18], [0.27, 0.36], [0.2, 0.36], [0.17, 0.54], [0.11, 0.54], [0.09, 0.7], [0.18, 0.74], [0.15, 0.8], [0, 0.86], [-0.15, 0.8], [-0.18, 0.74], [-0.09, 0.7], [-0.11, 0.54], [-0.17, 0.54], [-0.2, 0.36], [-0.27, 0.36], [-0.3, 0.18], [-0.38, 0.18]]),
    poly([[-0.02, 0.86], [0.02, 0.86], [0, 0.98]]),
  ],
  // Burj Khalifa: stepped setbacks up to a needle.
  Dubai: () => [
    poly([[-0.16, 0], [0.16, 0], [0.13, 0.25], [0.1, 0.25], [0.08, 0.5], [0.055, 0.5], [0.04, 0.72], [0.02, 0.72], [0.008, 1.05], [-0.008, 1.05], [-0.02, 0.72], [-0.04, 0.72], [-0.055, 0.5], [-0.08, 0.5], [-0.1, 0.25], [-0.13, 0.25]]),
  ],
  // Eiffel Tower: splayed legs with an arch, platforms, spire.
  Paris: () => {
    const s = poly([[-0.4, 0], [-0.26, 0], [-0.16, 0.14], [0.16, 0.14], [0.26, 0], [0.4, 0], [0.18, 0.3], [0.1, 0.55], [0.05, 0.85], [0.015, 1.0], [-0.015, 1.0], [-0.05, 0.85], [-0.1, 0.55], [-0.18, 0.3]]);
    const arch = new THREE.Path();
    arch.absellipse(0, 0.14, 0.13, 0.1, 0, Math.PI, false, 0);
    s.holes.push(arch);
    return [s, rect(-0.22, 0.28, 0.44, 0.03), rect(-0.13, 0.54, 0.26, 0.025)];
  },
  // Big Ben: square tower, clock face, pointed roof.
  London: () => {
    const s = poly([[-0.11, 0], [0.11, 0], [0.11, 0.62], [0.14, 0.62], [0.14, 0.78], [0.1, 0.78], [0, 0.98], [-0.1, 0.78], [-0.14, 0.78], [-0.14, 0.62], [-0.11, 0.62]]);
    const clock = new THREE.Path();
    clock.absarc(0, 0.7, 0.06, 0, Math.PI * 2, true);
    s.holes.push(clock);
    return [s];
  },
  // Empire State Building: art-deco steps and mast.
  "New York": () => [
    poly([[-0.24, 0], [0.24, 0], [0.24, 0.3], [0.18, 0.3], [0.18, 0.55], [0.12, 0.55], [0.12, 0.7], [0.07, 0.7], [0.05, 0.8], [0.015, 0.82], [0.008, 1.0], [-0.008, 1.0], [-0.015, 0.82], [-0.05, 0.8], [-0.07, 0.7], [-0.12, 0.7], [-0.12, 0.55], [-0.18, 0.55], [-0.18, 0.3], [-0.24, 0.3]]),
  ],
  // Golden Gate: deck, two towers and the main cable.
  "San Francisco": () => {
    const cable: Pts = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const px = -0.3 + t * 0.6;
      cable.push([px, 0.25 + 0.5 * Math.pow((px / 0.3), 2) * 0.62]);
    }
    const lower = cable.map(([px, py]) => [px, py - 0.025] as [number, number]).reverse();
    return [
      rect(-0.75, 0.2, 1.5, 0.05),
      rect(-0.33, 0, 0.06, 0.62),
      rect(0.27, 0, 0.06, 0.62),
      poly([...cable, ...lower]),
      poly([[-0.75, 0.25], [-0.3, 0.56], [-0.3, 0.53], [-0.72, 0.25]]),
      poly([[0.75, 0.25], [0.3, 0.56], [0.3, 0.53], [0.72, 0.25]]),
    ];
  },
  // Tokyo Tower: lattice tower with two observation decks.
  Tokyo: () => {
    const s = poly([[-0.34, 0], [-0.22, 0], [-0.12, 0.12], [0.12, 0.12], [0.22, 0], [0.34, 0], [0.14, 0.36], [0.07, 0.62], [0.03, 0.8], [0.01, 1.0], [-0.01, 1.0], [-0.03, 0.8], [-0.07, 0.62], [-0.14, 0.36]]);
    const arch = new THREE.Path();
    arch.absellipse(0, 0.12, 0.1, 0.08, 0, Math.PI, false, 0);
    s.holes.push(arch);
    return [s, rect(-0.17, 0.34, 0.34, 0.06), rect(-0.08, 0.6, 0.16, 0.05)];
  },
  // Marina Bay Sands: three towers carrying the sky deck.
  Singapore: () => [
    poly([[-0.36, 0], [-0.26, 0], [-0.24, 0.62], [-0.34, 0.62]]),
    poly([[-0.05, 0], [0.05, 0], [0.05, 0.62], [-0.05, 0.62]]),
    poly([[0.26, 0], [0.36, 0], [0.34, 0.62], [0.24, 0.62]]),
    poly([[-0.48, 0.62], [0.5, 0.62], [0.56, 0.68], [0.5, 0.7], [-0.46, 0.7]]),
  ],
};

/* -------------------------------- plane -------------------------------- */

function planeGeometry() {
  const parts: THREE.BufferGeometry[] = [];
  const body = new THREE.CylinderGeometry(0.11, 0.07, 1, 10);
  body.rotateX(Math.PI / 2);
  parts.push(body);
  const nose = new THREE.ConeGeometry(0.11, 0.3, 10);
  nose.rotateX(Math.PI / 2);
  nose.translate(0, 0, 0.65);
  parts.push(nose);
  const wing = new THREE.BoxGeometry(1.25, 0.04, 0.26);
  wing.translate(0, 0, 0.05);
  parts.push(wing);
  const tail = new THREE.BoxGeometry(0.45, 0.03, 0.14);
  tail.translate(0, 0, -0.42);
  parts.push(tail);
  const fin = new THREE.BoxGeometry(0.03, 0.26, 0.18);
  fin.translate(0, 0.14, -0.42);
  parts.push(fin);
  const positions: number[] = [];
  const normals: number[] = [];
  for (const p of parts) {
    const g = p.index ? p.toNonIndexed() : p;
    positions.push(...(g.attributes.position.array as Float32Array));
    normals.push(...(g.attributes.normal.array as Float32Array));
    p.dispose();
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  return merged;
}

function radialTexture(inner: string, outer: string) {
  const s = 128;
  const c = document.createElement("canvas");
  c.width = c.height = s;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, inner);
  g.addColorStop(1, outer);
  x.fillStyle = g;
  x.fillRect(0, 0, s, s);
  return new THREE.CanvasTexture(c);
}

/* ------------------------------- compass ------------------------------- */

function compassTexture() {
  const s = 512;
  const c = document.createElement("canvas");
  c.width = c.height = s;
  const x = c.getContext("2d")!;
  x.translate(s / 2, s / 2);
  const brass = "rgba(21,193,136,0.9)";
  x.strokeStyle = brass;
  x.fillStyle = brass;
  x.lineWidth = 5;
  x.beginPath();
  x.arc(0, 0, 240, 0, Math.PI * 2);
  x.stroke();
  x.lineWidth = 2;
  x.beginPath();
  x.arc(0, 0, 220, 0, Math.PI * 2);
  x.stroke();
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const r0 = i % 6 === 0 ? 196 : 208;
    x.beginPath();
    x.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
    x.lineTo(Math.cos(a) * 220, Math.sin(a) * 220);
    x.stroke();
  }
  // 16-point rose: long cardinal points, shorter intercardinals.
  const point = (a: number, len: number, w: number, light: boolean) => {
    x.save();
    x.rotate(a);
    x.fillStyle = light ? "rgba(192,239,217,0.95)" : "rgba(21,193,136,0.95)";
    x.beginPath();
    x.moveTo(0, -len);
    x.lineTo(w, 0);
    x.lineTo(0, 0);
    x.closePath();
    x.fill();
    x.fillStyle = light ? "rgba(21,193,136,0.95)" : "rgba(192,239,217,0.95)";
    x.beginPath();
    x.moveTo(0, -len);
    x.lineTo(-w, 0);
    x.lineTo(0, 0);
    x.closePath();
    x.fill();
    x.restore();
  };
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    if (i % 4 === 0) continue;
    point(a, i % 2 ? 90 : 140, i % 2 ? 12 : 22, i % 2 === 0);
  }
  for (let i = 0; i < 4; i++) point((i / 4) * Math.PI * 2, 190, 30, true);
  x.fillStyle = brass;
  x.font = "700 44px Georgia, serif";
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillText("N", 0, -168 + 0);
  x.fillText("S", 0, 168);
  x.fillText("E", 168, 0);
  x.fillText("W", -168, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function needleTexture() {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 512;
  const x = c.getContext("2d")!;
  x.fillStyle = "#d44684";
  x.beginPath();
  x.moveTo(32, 20);
  x.lineTo(50, 256);
  x.lineTo(14, 256);
  x.closePath();
  x.fill();
  x.fillStyle = "#c4efdb";
  x.beginPath();
  x.moveTo(14, 256);
  x.lineTo(50, 256);
  x.lineTo(32, 492);
  x.closePath();
  x.fill();
  x.fillStyle = "#143129";
  x.beginPath();
  x.arc(32, 256, 10, 0, Math.PI * 2);
  x.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* --------------------------------- map --------------------------------- */

const tmpA = new THREE.Vector3();
const tmpB = new THREE.Vector3();
const tmpUp = new THREE.Vector3(0, 0, 1);
const tmpM = new THREE.Matrix4();

export default function TravelMap({ compact = false }: { compact?: boolean }) {
  const camera = useThree((s) => s.camera);
  const gl = useThree((s) => s.gl);
  const dpr = useThree((s) => s.viewport.dpr);
  const rig = useRef<THREE.Group>(null);
  const pan = useRef<THREE.Group>(null);
  const plane = useRef<THREE.Mesh>(null);
  const shadow = useRef<THREE.Mesh>(null);
  const needle = useRef<THREE.Mesh>(null);
  const paperMat = useRef<THREE.MeshLambertMaterial>(null);
  const stampRefs = useRef<(THREE.Mesh | null)[]>([]);
  const landmarkRefs = useRef<(THREE.Group | null)[]>([]);
  const stampState = useRef(stations.map(() => ({ on: false, at: 0, k: 0 })));
  const heading = useRef(0);
  const LM = compact ? 1.05 : 1.8; // landmark size: smaller on phones, where the map sits closer

  const paper = useMemo(
    () => paperTexture(compact ? 2048 : 4096, compact ? 1024 : 2048, gl.capabilities.getMaxAnisotropy()),
    [compact, gl]
  );
  const paperGeo = useMemo(paperGeometry, []);
  const routeGeo = useMemo(routeGeometry, []);
  const planeGeo = useMemo(planeGeometry, []);
  const shadowTex = useMemo(() => radialTexture("rgba(0,0,0,0.75)", "rgba(0,0,0,0)"), []);
  const compassTex = useMemo(compassTexture, []);
  const needleTex = useMemo(needleTexture, []);
  const stamps = useMemo(
    () =>
      stations.map((s, i) => ({
        tex: stampTexture(s.city.name, s.word, i),
        // Alternate sides so neighbouring stops (Paris, London) don't stack.
        offset: new THREE.Vector2(i % 2 ? -3.4 : 3.4, i % 2 ? -2.6 : 2.4),
        rot: (Math.random() - 0.5) * 0.6,
      })),
    []
  );
  const landmarks = useMemo(
    () =>
      stations.map((s) => {
        const shapes = LANDMARKS[s.city.name]?.() ?? [];
        const g = new THREE.ExtrudeGeometry(shapes, { depth: 0.12, bevelEnabled: false, curveSegments: 10 });
        g.translate(0, 0, -0.06);
        return g;
      }),
    []
  );
  const landmarkMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#15c188",
        metalness: 0.75,
        roughness: 0.3,
        emissive: "#21735a",
        emissiveIntensity: 0.5,
      }),
    []
  );
  const routeUniforms = useMemo(
    () => ({ uProgress: { value: 0 }, uPx: { value: dpr }, uDim: { value: 1 } }),
    [dpr]
  );

  useEffect(
    () => () => {
      [paper, shadowTex, compassTex, needleTex, ...stamps.map((s) => s.tex)].forEach((t) => t.dispose());
      [paperGeo, routeGeo, planeGeo, ...landmarks].forEach((g) => g.dispose());
      landmarkMat.dispose();
    },
    [paper, shadowTex, compassTex, needleTex, stamps, paperGeo, routeGeo, planeGeo, landmarks, landmarkMat]
  );

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const r = rig.current;
    const p = pan.current;
    if (!r || !p) return;
    r.position.copy(camera.position);
    r.quaternion.copy(camera.quaternion);

    const s = THREE.MathUtils.clamp(world.station, 0, stations.length - 1);
    const leg = Math.min(Math.floor(s), LEGS - 1);
    const t = s - leg;
    const dim = 1 - 0.7 * world.reading;
    routeUniforms.uProgress.value = s;
    routeUniforms.uDim.value = dim;
    if (paperMat.current) {
      paperMat.current.emissiveIntensity = 0.55 * dim;
      paperMat.current.color.setScalar(0.32 * dim);
    }

    // The plane: on the current leg, climbing mid-flight and landing at the stop.
    legPoint(leg, t, tmpA);
    legPoint(leg, Math.min(1, t + 0.01), tmpB);
    if (t > 0.99) tmpB.copy(tmpA).sub(legPoint(leg, 0.98, new THREE.Vector3())).add(tmpA);
    const groundX = tmpA.x;
    const groundY = tmpA.y;
    const alt = 0.7 + 2.4 * Math.sin(Math.PI * t) + Math.sin(state.clock.elapsedTime * 2) * 0.08;
    tmpA.z += alt;
    tmpB.z += 0.7 + 2.4 * Math.sin(Math.PI * Math.min(1, t + 0.01));
    if (plane.current) {
      plane.current.position.copy(tmpA);
      tmpM.lookAt(tmpB, tmpA, tmpUp);
      plane.current.quaternion.setFromRotationMatrix(tmpM);
    }
    if (shadow.current) {
      shadow.current.position.set(groundX, groundY, paperZ(groundX, groundY) + 0.03);
      const sc = 1.6 + alt * 0.25;
      shadow.current.scale.set(sc, sc, 1);
      (shadow.current.material as THREE.MeshBasicMaterial).opacity = 0.55 / (1 + alt * 0.3);
    }

    // Keep the plane's position at the centre of the view (a little parallax with the pointer).
    const k = 1 - Math.exp(-4 * delta);
    p.position.x += (-groundX - world.pointer.x * 1.5 - p.position.x) * k;
    p.position.y += (-groundY - world.pointer.y * 1.0 - p.position.y) * k;

    // Compass needle swings to the heading of travel.
    const dx = tmpB.x - tmpA.x;
    const dy = tmpB.y - tmpA.y;
    if (Math.hypot(dx, dy) > 1e-4) {
      const target = Math.atan2(dy, dx) - Math.PI / 2;
      heading.current += Math.atan2(Math.sin(target - heading.current), Math.cos(target - heading.current)) * k;
    }
    if (needle.current) needle.current.rotation.z = heading.current + Math.sin(state.clock.elapsedTime * 1.7) * 0.04;

    // Stamps thump down as you arrive; landmarks rise at the stop you're on.
    const now = state.clock.elapsedTime;
    stamps.forEach((_, i) => {
      const st = stampState.current[i];
      const on = s >= i - 0.12;
      if (on && !st.on) st.at = now;
      st.on = on;
      const m = stampRefs.current[i];
      if (!m) return;
      const age = now - st.at;
      st.k = on ? Math.min(1, age / 0.28) : Math.max(0, st.k - delta * 4);
      const e = on ? 1 - Math.pow(1 - st.k, 3) : st.k;
      m.visible = st.k > 0.001;
      m.scale.setScalar(on ? 1 + (1 - e) * 0.9 : e);
      (m.material as THREE.MeshBasicMaterial).opacity = e * 0.9 * dim;
    });
    const near = (i: number) => Math.max(0, 1 - Math.abs(s - i) * 1.7);
    landmarkRefs.current.forEach((g, i) => {
      if (!g) return;
      // Home's temple rises again at the last stop: the trip ends where it began.
      const want = i === 0 ? Math.max(near(0), near(stations.length - 1)) : near(i);
      const cur = g.scale.z / LM;
      const next = cur + (want - cur) * (1 - Math.exp(-7 * delta));
      g.visible = next > 0.01;
      // Grow up out of the paper (the map's up is the group's z).
      g.scale.set(LM, LM, Math.max(0.001, next * LM));
      g.rotation.z = Math.sin(now * 0.6 + i) * 0.15;
    });
  });

  return (
    // Camera-locked rig; the map lies below and ahead like a chart on a table.
    <group ref={rig}>
      <group position={compact ? [0, -6, -20] : [0, -7, -22]} rotation={[-1.08, 0, 0]}>
        <group ref={pan}>
          <mesh geometry={paperGeo} renderOrder={-5}>
            <meshLambertMaterial
              ref={paperMat}
              map={paper}
              emissive="#ffffff"
              emissiveMap={paper}
              emissiveIntensity={0.75}
              fog={false}
            />
          </mesh>
          <points geometry={routeGeo} frustumCulled={false}>
            <shaderMaterial
              vertexShader={routeVertex}
              fragmentShader={routeFragment}
              uniforms={routeUniforms}
              transparent
              depthWrite={false}
            />
          </points>
          {stamps.map((st, i) => {
            const at = CITY_XY[i].clone().add(st.offset);
            // The final stop is home again: stamp a little further away.
            if (i === stations.length - 1) at.add(new THREE.Vector2(0, -4.5));
            return (
              <mesh
                key={i}
                ref={(m) => (stampRefs.current[i] = m)}
                position={[at.x, at.y, paperZ(at.x, at.y) + 0.12 + i * 0.002]}
                rotation={[0, 0, st.rot]}
                visible={false}
              >
                <planeGeometry args={[4.4, 4.4]} />
                <meshBasicMaterial map={st.tex} transparent opacity={0} depthWrite={false} fog={false} />
              </mesh>
            );
          })}
          {landmarks.map((geo, i) => {
            const c = CITY_XY[i];
            if (i === stations.length - 1) return null; // home's temple is already standing at stop 0
            return (
              <group key={i} ref={(g) => (landmarkRefs.current[i] = g)} position={[c.x, c.y, paperZ(c.x, c.y)]} scale={[LM, LM, 0.001]}>
                {/* Stand the silhouette up off the paper (its y axis becomes the map's up). */}
                <mesh geometry={geo} material={landmarkMat} rotation={[Math.PI / 2, 0, 0]} />
              </group>
            );
          })}
          {stations.map((s, i) =>
            i === stations.length - 1 ? null : (
              <mesh key={s.city.name + i} position={[CITY_XY[i].x, CITY_XY[i].y, paperZ(CITY_XY[i].x, CITY_XY[i].y) + 0.08]}>
                <circleGeometry args={[0.32, 24]} />
                <meshBasicMaterial color="#15c188" fog={false} />
              </mesh>
            )
          )}
          <mesh ref={shadow}>
            <planeGeometry args={[1, 0.6]} />
            <meshBasicMaterial map={shadowTex} transparent depthWrite={false} fog={false} />
          </mesh>
          <mesh ref={plane} geometry={planeGeo} scale={compact ? 0.75 : 1.15}>
            <meshStandardMaterial color="#e2f6ed" metalness={0.3} roughness={0.4} emissive="#c0efd9" emissiveIntensity={0.12} />
          </mesh>
        </group>
        {!compact && (
          <group position={[15, -3, 0.9]}>
            <mesh>
              <circleGeometry args={[3.2, 64]} />
              <meshBasicMaterial map={compassTex} color="#15c188" transparent opacity={0.75} depthWrite={false} fog={false} />
            </mesh>
            <mesh ref={needle} position={[0, 0, 0.05]}>
              <planeGeometry args={[0.42, 3.4]} />
              <meshBasicMaterial map={needleTex} color="#15c188" transparent depthWrite={false} fog={false} />
            </mesh>
          </group>
        )}
      </group>
    </group>
  );
}
