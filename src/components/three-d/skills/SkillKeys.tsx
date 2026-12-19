import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { layersTopDown } from "../../sections/technology";
import { studioBus } from "../../../worlds/studio/bus";
import IslandCanvas from "../IslandCanvas";
import { createField, layerCells, poke, raise, stepField, type Field } from "./field";
import { layerKey, pressKey, stepKey, tilt, type Key } from "./keys";

const LAYERS = layersTopDown();
const N = LAYERS.length;
// Rest colour, darker than card graphite: the lights lift it to about #17181b.
const GRAPHITE = new THREE.Color("#0b0c0e");
const BLUE = new THREE.Color("#093e78");
const LIME = new THREE.Color("#d4fd61");
const BONE = "#f4f1ee";
const MONO = '"JetBrains Mono Variable", ui-monospace, monospace';
const DISPLAY = '"Space Grotesk Variable", "Space Grotesk", system-ui, sans-serif';

const PITCH = (35 * Math.PI) / 180;
const YAW = Math.PI / 4;
const BLOCK = 0.84;
const BASE_H = 0.35;
const RISE = 0.9;

type Dims = { cols: number; rows: number; phone: boolean };

/** Wrap a label into at most `max` lines that fit `width` px. */
function wrap(g: CanvasRenderingContext2D, text: string, width: number, max: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const t = line ? `${line} ${w}` : w;
    if (g.measureText(t).width > width && line) {
      lines.push(line);
      line = w;
    } else line = t;
  }
  if (line) lines.push(line);
  return lines.slice(0, max);
}

/** A key's face: the layer's name, and an engraving (normal map) cut from the same letters. */
function keyFace(label: string, lit: boolean): { map: THREE.CanvasTexture; normal: THREE.CanvasTexture } {
  const S = 256;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d")!;
  g.fillStyle = "#121316";
  g.fillRect(0, 0, S, S);
  g.font = `600 30px ${DISPLAY}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  const lines = wrap(g, label.toUpperCase(), S * 0.78, 3);
  const lh = 36;
  // Height for the engraving: the letters, softened.
  const hc = document.createElement("canvas");
  hc.width = hc.height = S;
  const hg = hc.getContext("2d")!;
  hg.fillStyle = "#fff";
  hg.fillRect(0, 0, S, S);
  hg.filter = "blur(2px)";
  hg.font = g.font;
  hg.textAlign = "center";
  hg.textBaseline = "middle";
  hg.fillStyle = "#000";
  lines.forEach((l, i) => {
    const y = S / 2 + (i - (lines.length - 1) / 2) * lh;
    hg.fillText(l, S / 2, y);
  });
  g.fillStyle = lit ? "#d4fd61" : BONE;
  lines.forEach((l, i) => g.fillText(l, S / 2, S / 2 + (i - (lines.length - 1) / 2) * lh));
  // Sobel the height into a normal map.
  const src = hg.getImageData(0, 0, S, S).data;
  const out = g.createImageData(S, S);
  const at = (x: number, y: number) => src[((Math.min(S - 1, Math.max(0, y)) * S + Math.min(S - 1, Math.max(0, x))) << 2)] / 255;
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * 2.5;
      const dy = (at(x, y + 1) - at(x, y - 1)) * 2.5;
      const l = Math.hypot(dx, dy, 1);
      const o = (y * S + x) << 2;
      out.data[o] = ((-dx / l) * 0.5 + 0.5) * 255;
      out.data[o + 1] = ((dy / l) * 0.5 + 0.5) * 255;
      out.data[o + 2] = ((1 / l) * 0.5 + 0.5) * 255;
      out.data[o + 3] = 255;
    }
  const nc = document.createElement("canvas");
  nc.width = nc.height = S;
  nc.getContext("2d")!.putImageData(out, 0, 0);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return { map, normal: new THREE.CanvasTexture(nc) };
}

/** A skill's name tag: black on lime, as a sprite over its block. */
function tagTexture(name: string): { tex: THREE.CanvasTexture; aspect: number } {
  const c = document.createElement("canvas");
  const g = c.getContext("2d")!;
  const font = `600 26px ${MONO}`;
  g.font = font;
  const lines = wrap(g, name, 260, 2);
  const w = Math.ceil(Math.max(...lines.map((l) => g.measureText(l).width))) + 28;
  const h = lines.length * 30 + 16;
  c.width = w;
  c.height = h;
  g.font = font;
  g.fillStyle = "#d4fd61";
  g.beginPath();
  g.roundRect(0, 0, w, h, 10);
  g.fill();
  g.fillStyle = "#0b0b0c";
  g.textBaseline = "top";
  lines.forEach((l, i) => g.fillText(l, 14, 9 + i * 30));
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return { tex, aspect: w / h };
}

/** Cells for a layer's skills: spread a block apart so their tags do not collide. */
function skillCells(count: number, cols: number, rows: number): number[] {
  const hc = Math.ceil(cols / 2), hr = Math.ceil(rows / 2);
  return layerCells(count, hc, hr).map((i) => {
    const c = Math.min(cols - 1, (i % hc) * 2 + (cols % 2 ? 0 : 1) - 0);
    const r = Math.min(rows - 1, Math.floor(i / hc) * 2);
    return r * cols + c;
  });
}

function Scene({ dims, layer, onLayer, api }: { dims: Dims; layer: number; onLayer(i: number): void; api: React.MutableRefObject<{ key(k: string): void } | null> }) {
  const { gl, scene, camera, size } = useThree();
  const { cols, rows, phone } = dims;
  const field = useRef<Field>(createField(cols, rows));
  if (field.current.cols !== cols || field.current.rows !== rows) field.current = createField(cols, rows);
  const keys = useRef<Key[]>(LAYERS.map(() => ({ press: 0, vel: 0 })));
  const tilts = useRef(LAYERS.map(() => ({ rx: 0, ry: 0, tx: 0, ty: 0 })));
  const blocks = useRef<THREE.InstancedMesh>(null);
  const keyRow = useRef<THREE.Group>(null);
  const keyCaps = useRef<(THREE.Group | null)[]>([]);
  const tagRefs = useRef<(THREE.Sprite | null)[]>([]);

  // Iso camera framed on the field.
  useEffect(() => {
    const d = 30;
    camera.position.set(d * Math.cos(PITCH) * Math.sin(YAW), d * Math.sin(PITCH), d * Math.cos(PITCH) * Math.cos(YAW));
    camera.lookAt(0, 0, 0);
    const across = (cols + rows) * Math.SQRT1_2 + 1;
    (camera as THREE.OrthographicCamera).zoom = size.width / across;
    camera.updateProjectionMatrix();
  }, [camera, size.width, cols, rows]);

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

  const blockGeo = useMemo(() => {
    const g = new RoundedBoxGeometry(BLOCK, 1, BLOCK, 3, 0.09);
    g.translate(0, 0.5, 0); // stand on its base, so scaling y raises it
    return g;
  }, []);
  const blockMat = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.1, envMapIntensity: 0.12 }), []);
  const capGeo = useMemo(() => new RoundedBoxGeometry(1, 1, 0.62, 4, 0.14), []);
  const coreGeo = useMemo(() => new RoundedBoxGeometry(0.74, 0.74, 0.36, 3, 0.08), []);
  const glass = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: "#ffffff",
        transmission: 0.85,
        thickness: 0.6,
        roughness: 0.05,
        iridescence: 0.5,
        iridescenceIOR: 1.3,
        ior: 1.45,
        clearcoat: 1,
        envMapIntensity: 0.55,
      }),
    [],
  );
  const faces = useMemo(() => LAYERS.map((l) => [keyFace(l.label, false), keyFace(l.label, true)] as const), []);
  const coreMats = useMemo(
    () => faces.map(([off]) => new THREE.MeshStandardMaterial({ map: off.map, emissiveMap: off.map, emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.7, normalMap: off.normal, normalScale: new THREE.Vector2(0.8, 0.8), roughness: 0.35, metalness: 0.2 })),
    [faces],
  );
  useEffect(() => {
    coreMats.forEach((m, i) => {
      const f = faces[i][i === layer ? 1 : 0];
      m.map = f.map;
      m.emissiveMap = f.map;
      m.normalMap = f.normal;
      m.needsUpdate = true;
    });
  }, [layer, coreMats, faces]);

  const tags = useMemo(() => LAYERS.map((l) => l.skills.map((s) => tagTexture(s))), []);
  useEffect(
    () => () => {
      [blockGeo, blockMat, capGeo, coreGeo, glass].forEach((o) => o.dispose());
      faces.forEach((p) => p.forEach((f) => (f.map.dispose(), f.normal.dispose())));
      coreMats.forEach((m) => m.dispose());
      tags.forEach((l) => l.forEach((t) => t.tex.dispose()));
    },
    [blockGeo, blockMat, capGeo, coreGeo, glass, faces, coreMats, tags],
  );

  // A new layer: a ripple from its key's side, then its skills rise.
  const cells = useMemo(() => skillCells(LAYERS[layer].skills.length, cols, rows), [layer, cols, rows]);
  const first = useRef(true);
  useEffect(() => {
    const f = field.current;
    if (first.current) {
      first.current = false;
      raise(f, cells);
      return;
    }
    raise(f, []);
    const col = (layer / Math.max(1, N - 1)) * (cols - 1);
    poke(f, col, 0, 5);
    const id = window.setTimeout(() => raise(f, cells), 220);
    return () => window.clearTimeout(id);
  }, [cells, layer, cols]);

  // Pressing a key, by pointer or keyboard.
  const press = (i: number) => {
    pressKey(keys.current[i]);
    onLayer(i);
  };
  useEffect(() => {
    api.current = {
      key(k: string) {
        if (k === "Enter" || k === " ") pressKey(keys.current[layer]);
        else {
          const next = layerKey(layer, k, N);
          if (next !== layer) press(next);
        }
      },
    };
  });

  // The pointer pushes the field under it.
  const lastCell = useRef(-1);
  const onFieldMove = (e: ThreeEvent<PointerEvent>) => {
    const c = Math.round(e.point.x + (cols - 1) / 2);
    const r = Math.round(e.point.z + (rows - 1) / 2);
    if (c < 0 || r < 0 || c >= cols || r >= rows) return;
    const i = r * cols + c;
    if (i === lastCell.current) return;
    lastCell.current = i;
    poke(field.current, c, r, phone ? 2.2 : 1.6);
  };

  const m4 = useMemo(() => new THREE.Matrix4(), []);
  const col = useMemo(() => new THREE.Color(), []);
  const up = useMemo(() => new THREE.Vector3(), []);
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 1 / 30);
    const f = field.current;
    stepField(f, dt);
    const mesh = blocks.current;
    if (mesh) {
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          const h = f.h[i];
          const y = Math.max(0.08, BASE_H + h * RISE);
          m4.makeScale(1, y, 1).setPosition(c - (cols - 1) / 2, 0, r - (rows - 1) / 2);
          mesh.setMatrixAt(i, m4);
          // Graphite at rest, blue as it rises, lime at the crest.
          const t = THREE.MathUtils.clamp(h / 0.8, 0, 1);
          col.copy(GRAPHITE).lerp(BLUE, t);
          if (h > 0.8) col.lerp(LIME, THREE.MathUtils.clamp((h - 0.8) / 0.25, 0, 1));
          mesh.setColorAt(i, col);
        }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
    // Tags ride on their blocks.
    cells.forEach((cell, k) => {
      const s = tagRefs.current[k];
      if (!s) return;
      s.position.y = Math.max(0.08, BASE_H + f.h[cell] * RISE) + 0.38;
      (s.material as THREE.SpriteMaterial).opacity = THREE.MathUtils.clamp((f.h[cell] - 0.5) / 0.4, 0, 1);
    });
    // The key row faces the camera, high in the view.
    const row = keyRow.current;
    if (row) {
      row.quaternion.copy(camera.quaternion);
      const cam = camera as THREE.OrthographicCamera;
      const halfH = (cam.top - cam.bottom) / 2 / cam.zoom;
      up.set(0, 1, 0).applyQuaternion(camera.quaternion);
      row.position.copy(up.multiplyScalar(halfH - scale * 0.85));
      // toward the camera, in front of the field
      row.position.add(new THREE.Vector3(0, 0, 1).applyQuaternion(camera.quaternion).multiplyScalar(8));
    }
    keys.current.forEach((k, i) => {
      stepKey(k, dt);
      const t = tilts.current[i];
      t.rx += (t.tx - t.rx) * Math.min(1, dt * 10);
      t.ry += (t.ty - t.ry) * Math.min(1, dt * 10);
      const g = keyCaps.current[i];
      if (g) {
        g.position.z = k.press * 0.5;
        g.rotation.set(t.rx + 0.18, t.ry - 0.22, 0);
      }
    });
  });

  // Keys are sized in pixels, whatever the field's zoom.
  const zoom = size.width / ((cols + rows) * Math.SQRT1_2 + 1);
  const keyPx = phone ? size.width / 8.4 : Math.min(118, size.width / 10);
  const scale = keyPx / zoom;
  const keyW = scale * 1.22;
  const onKeyMove = (i: number) => (e: ThreeEvent<PointerEvent>) => {
    if (e.pointerType !== "mouse") return;
    const g = keyCaps.current[i];
    if (!g) return;
    const p = g.getWorldPosition(new THREE.Vector3()).project(camera);
    const cx = ((p.x + 1) / 2) * size.width, cy = ((1 - p.y) / 2) * size.height;
    const px = (camera as THREE.OrthographicCamera).zoom * scale;
    const rect = gl.domElement.getBoundingClientRect();
    const t = tilt(e.clientX - rect.left, e.clientY - rect.top, { x: cx - px / 2, y: cy - px / 2, w: px, h: px });
    tilts.current[i].tx = t.rx;
    tilts.current[i].ty = t.ry;
  };

  return (
    <>
      <ambientLight intensity={0.45} />
      <directionalLight position={[6, 14, 8]} intensity={1.1} color={BONE} />
      <directionalLight position={[-8, 3, -6]} intensity={3.2} color="#093e78" />
      <pointLight position={[0, 4, 0]} intensity={8} distance={18} color="#093e78" />

      <instancedMesh ref={blocks} args={[blockGeo, blockMat, cols * rows]} key={`${cols}x${rows}`} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.6, 0]} onPointerMove={onFieldMove}>
        <planeGeometry args={[cols, rows]} />
        <meshBasicMaterial visible={false} />
      </mesh>
      {cells.map((cell, k) => {
        const t = tags[layer][k];
        if (!t) return null;
        const h = 0.34;
        return (
          <sprite
            key={`${layer}-${k}`}
            ref={(s) => (tagRefs.current[k] = s)}
            position={[(cell % cols) - (cols - 1) / 2, 1, Math.floor(cell / cols) - (rows - 1) / 2]}
            scale={[h * t.aspect, h, 1]}
            renderOrder={5}
          >
            <spriteMaterial map={t.tex} transparent depthTest={false} opacity={0} />
          </sprite>
        );
      })}

      <group ref={keyRow}>
        {LAYERS.map((l, i) => (
          <group key={l.key} position={[(i - (N - 1) / 2) * keyW, 0, 0]} scale={scale}>
            <group ref={(g) => (keyCaps.current[i] = g)}>
              <mesh
                geometry={capGeo}
                material={glass}
                onClick={(e) => {
                  e.stopPropagation();
                  press(i);
                }}
                onPointerMove={onKeyMove(i)}
                onPointerOut={() => {
                  tilts.current[i].tx = tilts.current[i].ty = 0;
                }}
              />
              <mesh geometry={coreGeo} material={coreMats[i]} />
            </group>
          </group>
        ))}
      </group>
    </>
  );
}

/**
 * Skills: six glass keycaps, one per layer of the stack, over a field of
 * blocks that swell under the pointer. Pressing a key (click, tap, arrows,
 * Enter) brings its layer up: a ripple runs from its side and that layer's
 * skills rise with their names on top.
 */
export default function SkillKeys({ layer, onLayer }: { layer: number; onLayer(i: number): void }) {
  const [dims, setDims] = useState<Dims>(() => {
    const phone = typeof window !== "undefined" && window.innerWidth < 768;
    return phone ? { cols: 10, rows: 8, phone } : { cols: 16, rows: 10, phone };
  });
  useEffect(() => {
    const on = () => {
      const phone = window.innerWidth < 768;
      setDims((d) => (d.phone === phone ? d : phone ? { cols: 10, rows: 8, phone } : { cols: 16, rows: 10, phone }));
    };
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  const api = useRef<{ key(k: string): void } | null>(null);
  const box = useRef<HTMLDivElement>(null);

  // The keys take the stage as the bust sinks away.
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const el = box.current;
      if (el) {
        const out = studioBus.stack.out ?? 1;
        el.style.opacity = String(out);
        el.style.pointerEvents = out > 0.5 ? "auto" : "none";
        el.style.visibility = out < 0.01 ? "hidden" : "visible";
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const l = LAYERS[layer];
  return (
    <div ref={box} className="skill-keys">
      <IslandCanvas
        orthographic
        camera={{ position: [10, 10, 10], zoom: 40, near: 0.1, far: 200 }}
        className="skill-keys-stage"
        label="Stack layers — arrow keys choose a layer"
        onKeyDown={(e) => {
          if (["ArrowLeft", "ArrowRight", "Enter", " "].includes(e.key)) {
            e.preventDefault();
            api.current?.key(e.key);
          }
        }}
      >
        <Scene dims={dims} layer={layer} onLayer={onLayer} api={api} />
      </IslandCanvas>
      <div className="skill-keys-caption">
        <p className="t-hud stack-count">
          <span className="t-accent">{String(layer + 1).padStart(2, "0")}</span> / {String(N).padStart(2, "0")}
        </p>
        <h3 className="stack-name">{l.label}</h3>
        <p className="stack-blurb">{l.blurb}</p>
      </div>
    </div>
  );
}
