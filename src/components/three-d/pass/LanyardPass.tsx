import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { profile } from "../../../data/resume";
import { BEBAS, C, POSTER_FONTS, cardFontsReady } from "../../sections/cardArt";
import { createStrap, end, flickSpin, flipSpin, stepSpin, stepStrap, type Spin, type Vec3 } from "./strap";

const W = 0.86, H = 1.2, D = 0.035, R = 0.07;
const NODES = 14;
const STRAP_W = 0.09;
const CLIP = 0.07;
const TEX_W = 512, TEX_H = Math.round((TEX_W * H) / W);

function roundRect(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/** A flat rounded face whose texture spans it edge to edge. */
function faceGeometry(w: number, h: number, r: number): THREE.ShapeGeometry {
  const g = new THREE.ShapeGeometry(roundRect(w, h, r), 8);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
  return g;
}

function rr(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function canvas(): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = TEX_W;
  c.height = TEX_H;
  return [c, c.getContext("2d")!];
}

/** Front: the photo, name and title in bone on card graphite. */
function paintFront(g: CanvasRenderingContext2D, photo: HTMLImageElement | null) {
  const w = TEX_W, h = TEX_H, m = 34;
  g.fillStyle = C.graphite;
  g.fillRect(0, 0, w, h);
  // the strap slot
  g.fillStyle = C.obsidian;
  rr(g, w / 2 - 46, 20, 92, 14, 7);
  g.fill();
  g.font = `500 17px ${POSTER_FONTS.mono}`;
  g.fillStyle = C.steel;
  g.textBaseline = "top";
  g.fillText(profile.subtitle.toUpperCase(), m, 54);
  const px = m, py = 88, pw = w - m * 2, ph = Math.round(pw * 0.92);
  g.save();
  rr(g, px, py, pw, ph, 18);
  g.clip();
  g.fillStyle = C.obsidian;
  g.fillRect(px, py, pw, ph);
  if (photo) {
    const s = Math.max(pw / photo.naturalWidth, ph / photo.naturalHeight);
    const dw = photo.naturalWidth * s, dh = photo.naturalHeight * s;
    g.drawImage(photo, px + (pw - dw) / 2, py + (ph - dh) * 0.2, dw, dh);
  }
  // a blue wash low on the photo, so the name reads
  const grd = g.createLinearGradient(0, py + ph * 0.55, 0, py + ph);
  grd.addColorStop(0, "rgba(9,62,120,0)");
  grd.addColorStop(1, "rgba(9,62,120,0.55)");
  g.fillStyle = grd;
  g.fillRect(px, py, pw, ph);
  g.restore();
  g.fillStyle = C.bone;
  g.font = `112px ${BEBAS}`;
  g.textBaseline = "alphabetic";
  g.fillText(profile.first.toUpperCase(), m, py + ph + 104);
  g.fillStyle = C.red; // lime
  g.fillRect(m, py + ph + 122, 56, 6);
  g.font = `500 20px ${POSTER_FONTS.mono}`;
  g.fillStyle = "#a8a9ae";
  g.fillText(profile.title.toUpperCase(), m, py + ph + 160);
}

/** Back: lime, with black type — how to reach the owner. */
function paintBack(g: CanvasRenderingContext2D) {
  const w = TEX_W, h = TEX_H, m = 38;
  g.fillStyle = C.red; // lime
  g.fillRect(0, 0, w, h);
  g.fillStyle = C.obsidian;
  rr(g, w / 2 - 46, 20, 92, 14, 7);
  g.fill();
  g.textBaseline = "alphabetic";
  let size = 150;
  const widest = () => Math.max(g.measureText(profile.first.toUpperCase()).width, g.measureText(profile.last.toUpperCase()).width);
  g.font = `${size}px ${BEBAS}`;
  while (widest() > w - m * 2 && size > 40) g.font = `${(size -= 4)}px ${BEBAS}`;
  g.fillText(profile.first.toUpperCase(), m, 70 + size);
  g.fillText(profile.last.toUpperCase(), m, 70 + size * 1.9);
  const rows: [string, string][] = [
    ["Email", profile.email],
    ["WhatsApp", profile.phone],
    ["GitHub", profile.github.replace(/^https?:\/\//, "")],
    ["LinkedIn", profile.linkedin.replace(/^https?:\/\//, "")],
  ];
  let y = Math.round(110 + size * 2);
  for (const [k, v] of rows) {
    g.fillRect(m, y, w - m * 2, 2);
    g.font = `500 19px ${POSTER_FONTS.mono}`;
    g.fillText(k.toUpperCase(), m, y + 32);
    g.font = `700 27px ${POSTER_FONTS.display}`;
    let t = v;
    while (g.measureText(t).width > w - m * 2 && t.length > 4) t = t.slice(0, -2);
    g.fillText(t === v ? v : `${t}…`, m, y + 68);
    y += 92;
  }
}

function shadowTexture(): THREE.Texture {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, "rgba(0,0,0,0.55)");
  grd.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export type PassControl = { flip: () => void };

/**
 * The contact pass on its lime strap, for use inside an R3F canvas. Drag it
 * to swing it, flick sideways to spin it, click (or `control.flip()`) to
 * turn it over.
 */
export function PassScene({ anchor, control, phone }: { anchor: Vec3; control: { current: PassControl | null }; phone: boolean }) {
  const { camera, gl, scene } = useThree();
  const strap = useMemo(() => {
    const s = createStrap(NODES, 1.55, anchor);
    // Arrive swinging: the free end starts off to one side.
    for (let i = 1; i < NODES; i++) s.prev[i * 3] = s.p[i * 3] += (i / NODES) * 0.45;
    return s;
  }, [anchor]);
  const spin = useRef<Spin>({ angle: -0.9, vel: 0 });
  const card = useRef<THREE.Group>(null);
  const shadow = useRef<THREE.Mesh>(null);

  // Environment for the acrylic's glare.
  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    const before = scene.environment;
    scene.environment = env;
    return () => {
      scene.environment = before;
      env.dispose();
      pm.dispose();
    };
  }, [gl, scene]);

  const { front, back, strapGeo, body, face, shadowTex } = useMemo(() => {
    const [fc, fg] = canvas();
    const [bc, bg] = canvas();
    paintFront(fg, null);
    paintBack(bg);
    const front = new THREE.CanvasTexture(fc);
    const back = new THREE.CanvasTexture(bc);
    for (const t of [front, back]) {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
    }
    const strapGeo = new THREE.BufferGeometry();
    strapGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(NODES * 2 * 3), 3));
    const idx: number[] = [];
    for (let i = 0; i < NODES - 1; i++) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    strapGeo.setIndex(idx);
    const body = new THREE.ExtrudeGeometry(roundRect(W, H, R), { depth: D, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 3, curveSegments: 8 });
    body.translate(0, 0, -D / 2);
    const face = faceGeometry(W - 0.07, H - 0.07, R * 0.7);
    return { front, back, strapGeo, body, face, shadowTex: shadowTexture() };
  }, []);

  // Fonts and the photo arrive after the first paint: paint again.
  useEffect(() => {
    let dead = false;
    const img = new Image();
    img.decoding = "async";
    img.src = profile.photoUrl;
    Promise.all([cardFontsReady(), img.decode().then(() => img, () => null)]).then(([, photo]) => {
      if (dead) return;
      paintFront((front.image as HTMLCanvasElement).getContext("2d")!, photo);
      paintBack((back.image as HTMLCanvasElement).getContext("2d")!);
      front.needsUpdate = back.needsUpdate = true;
    });
    return () => {
      dead = true;
      for (const o of [front, back, strapGeo, body, face, shadowTex]) o.dispose();
    };
  }, [front, back, strapGeo, body, face, shadowTex]);

  useEffect(() => {
    control.current = { flip: () => flipSpin(spin.current) };
    return () => {
      control.current = null;
    };
  }, [control]);

  // Drag: the strap's end follows the pointer on the card's plane.
  const ray = useMemo(() => new THREE.Raycaster(), []);
  const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), []);
  const onDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    const rect = gl.domElement.getBoundingClientRect();
    const hit = new THREE.Vector3();
    const at = (x: number, y: number) => {
      ray.setFromCamera(new THREE.Vector2(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1), camera);
      return ray.ray.intersectPlane(plane, hit) ? hit.clone() : null;
    };
    const start = at(e.clientX, e.clientY);
    if (!start) return;
    const e0 = end(strap);
    const off = new THREE.Vector3(e0[0] - start.x, e0[1] - start.y, 0);
    const sx = e.clientX, sy = e.clientY;
    let lx = sx, lt = performance.now(), vx = 0, moved = 0;
    const move = (ev: PointerEvent) => {
      const p = at(ev.clientX, ev.clientY);
      moved = Math.max(moved, Math.hypot(ev.clientX - sx, ev.clientY - sy));
      if (moved >= 6 && p) strap.held = [p.x + off.x, p.y + off.y, 0];
      const now = performance.now();
      vx = THREE.MathUtils.lerp(vx, (ev.clientX - lx) / Math.max(1, now - lt), 0.6);
      lx = ev.clientX;
      lt = now;
    };
    const finish = (cancelled: boolean) => () => {
      strap.held = null;
      if (!cancelled) {
        if (moved < 6) flipSpin(spin.current);
        else if (performance.now() - lt < 100) flickSpin(spin.current, vx);
      }
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("blur", cancel);
    };
    const up = finish(false), cancel = finish(true);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("blur", cancel);
  };

  const dir = useMemo(() => new THREE.Vector3(), []);
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 1 / 30);
    // Two substeps keep the chain stiff at low frame rates.
    stepStrap(strap, anchor, dt / 2);
    stepStrap(strap, anchor, dt / 2);
    stepSpin(spin.current, dt);
    const e = end(strap);
    const j = (NODES - 2) * 3;
    dir.set(e[0] - strap.p[j], e[1] - strap.p[j + 1], e[2] - strap.p[j + 2]).normalize();
    const g = card.current;
    if (g) {
      g.position.set(e[0], e[1], e[2]);
      g.rotation.set(0, spin.current.angle, Math.atan2(dir.x, -dir.y), "ZYX");
    }
    // The ribbon twists from flat at the top to the card's turn at the bottom.
    const pos = strapGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < NODES; i++) {
      const th = (spin.current.angle * i) / (NODES - 1);
      const ox = (Math.cos(th) * STRAP_W) / 2, oz = (-Math.sin(th) * STRAP_W) / 2;
      const x = strap.p[i * 3], y = strap.p[i * 3 + 1], z = strap.p[i * 3 + 2];
      pos.setXYZ(i * 2, x - ox, y, z - oz);
      pos.setXYZ(i * 2 + 1, x + ox, y, z + oz);
    }
    pos.needsUpdate = true;
    strapGeo.computeVertexNormals();
    strapGeo.computeBoundingSphere();
    if (shadow.current) {
      shadow.current.position.x = e[0];
      const m = shadow.current.material as THREE.MeshBasicMaterial;
      m.opacity = 0.55 * Math.max(0.25, Math.abs(Math.cos(spin.current.angle)));
      shadow.current.scale.x = 0.35 + 0.65 * Math.abs(Math.cos(spin.current.angle));
    }
  });

  return (
    <group>
      <ambientLight intensity={0.35} />
      <directionalLight position={[2.5, 3, 4]} intensity={2.2} color="#f4f1ee" />
      <directionalLight position={[-3, 1.2, -2.5]} intensity={4} color="#093e78" />
      <pointLight position={[-1.6, -0.4, 1.4]} intensity={3} distance={6} color="#093e78" />

      <mesh geometry={strapGeo}>
        <meshStandardMaterial color="#d4fd61" emissive="#d4fd61" emissiveIntensity={0.2} roughness={0.7} side={THREE.DoubleSide} />
      </mesh>

      <group ref={card}>
        {/* clip */}
        <mesh position={[0, -CLIP / 2, 0]}>
          <boxGeometry args={[0.12, CLIP, 0.05]} />
          <meshStandardMaterial color="#858994" metalness={0.9} roughness={0.3} />
        </mesh>
        <group position={[0, -CLIP - H / 2, 0]}>
          <mesh geometry={face} position={[0, 0, D / 2 + 0.01]} onPointerDown={onDown}>
            <meshPhysicalMaterial map={front} roughness={0.45} clearcoat={1} clearcoatRoughness={0.06} envMapIntensity={0.6} />
          </mesh>
          <mesh geometry={face} position={[0, 0, -D / 2 - 0.01]} rotation={[0, Math.PI, 0]} onPointerDown={onDown}>
            <meshPhysicalMaterial map={back} roughness={0.45} clearcoat={1} clearcoatRoughness={0.06} envMapIntensity={0.6} />
          </mesh>
          <mesh geometry={body} onPointerDown={onDown}>
            <meshPhysicalMaterial
              color="#ffffff"
              transmission={1}
              thickness={0.35}
              ior={1.5}
              roughness={phone ? 0.2 : 0.08}
              clearcoat={1}
              clearcoatRoughness={0.05}
              iridescence={0.2}
              envMapIntensity={1.4}
            />
          </mesh>
        </group>
      </group>

      <mesh ref={shadow} position={[0, anchor[1] - 1.55 - CLIP - H - 0.25, -0.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.5, 0.45]} />
        <meshBasicMaterial map={shadowTex} transparent depthWrite={false} />
      </mesh>
    </group>
  );
}
