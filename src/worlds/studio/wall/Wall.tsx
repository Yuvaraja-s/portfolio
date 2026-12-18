import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { projects } from "../../../data/resume";
import { POSTER_H, POSTER_W, drawProjectPoster } from "../../../components/sections/projectPosters";
import { cardFontsReady } from "../../../components/sections/cardArt";
import { CHAPTERS } from "../timeline";
import { studioBus } from "../bus";
import { CAM, SCREEN_H, SCREEN_W, pick, rollAt, slotCount, wallLayout } from "./layout";

const CHAPTER = CHAPTERS.findIndex((c) => c.id === "projects");
const FLY = 0.6; // s
const FRONT = 3.2; // a picked screen comes to rest this far in front of the camera

/** Not a click on the wall: the page's own controls and text take theirs. */
const onPage = (t: EventTarget | null) =>
  t instanceof Element && !!t.closest("a,button,input,textarea,select,summary,details,label,[role=button],[tabindex],p,h1,h2,h3,h4,li");

export type WallState = { chapter: number; local: number };

/** Chapter 04: every project as a screen on a wall that wraps round the camera and rolls past with scroll. */
export default function Wall({ state }: { state: WallState }) {
  const n = slotCount(projects.length);
  const slots = useMemo(() => wallLayout(n), [n]);
  const [textures, setTextures] = useState<THREE.Texture[] | null>(null);
  const group = useRef<THREE.Group>(null);
  const meshes = useRef<(THREE.Mesh | null)[]>([]);
  const fly = useRef<{ k: number; t: number; dir: 1 | -1 } | null>(null);
  const size = useThree((s) => s.size);
  const invalidate = useThree((s) => s.invalidate);

  useEffect(() => {
    let live = true;
    let made: THREE.Texture[] = [];
    cardFontsReady().then(() => {
      if (!live) return;
      made = projects.map((p, i) => {
        const c = document.createElement("canvas");
        c.width = POSTER_W;
        c.height = POSTER_H;
        drawProjectPoster(c.getContext("2d")!, p, i, POSTER_W, POSTER_H);
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 4;
        return t;
      });
      setTextures(made);
      invalidate();
    });
    return () => {
      live = false;
      made.forEach((t) => t.dispose());
    };
  }, [invalidate]);

  // A click on the wall (not on the page's copy or controls) picks the screen under it.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (state.chapter !== CHAPTER || onPage(e.target) || fly.current) return;
      const ndcX = (e.clientX / size.width) * 2 - 1;
      const ndcY = 1 - (e.clientY / size.height) * 2;
      const k = pick(ndcX, ndcY, rollAt(state.local), n, { fov: CAM.fov, aspect: size.width / size.height });
      if (k == null) return;
      fly.current = { k, t: 0, dir: 1 };
      invalidate();
      window.setTimeout(() => studioBus.pick(projects[k % projects.length].key), FLY * 1000);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && fly.current) {
        fly.current.dir = -1;
        invalidate();
      }
    };
    window.addEventListener("click", onClick);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("click", onClick);
      window.removeEventListener("keydown", onKey);
    };
  }, [state, size, n, invalidate]);

  const target = useMemo(() => new THREE.Vector3(), []);
  useFrame((_, dt) => {
    const g = group.current;
    if (!g) return;
    g.visible = state.chapter === CHAPTER && !!textures;
    if (!g.visible) {
      fly.current = null;
      return;
    }
    const roll = rollAt(state.local);
    g.rotation.y = roll;
    const f = fly.current;
    if (f) {
      f.t = Math.min(1, Math.max(0, f.t + (f.dir * dt) / FLY));
      if (f.t < 1 && f.t > 0) invalidate();
      if (f.t === 0 && f.dir === -1) fly.current = null;
    }
    meshes.current.forEach((m, k) => {
      if (!m) return;
      const s = slots[k];
      const e = f && f.k === k ? f.t * f.t * (3 - 2 * f.t) : 0;
      // the camera's straight-ahead point, in the wall's own (rolled) frame
      target.set(FRONT * Math.sin(roll), 0, -FRONT * Math.cos(roll));
      m.position.set(s.pos[0], s.pos[1], s.pos[2]).lerp(target, e);
      m.rotation.y = s.rotY + (-roll - s.rotY) * e;
      (m.material as THREE.MeshBasicMaterial).opacity = f && f.k !== k ? 1 - 0.75 * f.t : 1;
    });
  });

  return (
    <group ref={group} visible={false}>
      {textures &&
        slots.map((_, k) => (
          <mesh key={k} ref={(m) => void (meshes.current[k] = m)}>
            <planeGeometry args={[SCREEN_W, SCREEN_H]} />
            <meshBasicMaterial map={textures[k % textures.length]} toneMapped={false} transparent />
          </mesh>
        ))}
    </group>
  );
}
