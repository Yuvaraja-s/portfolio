import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { Gesture } from "../../lib/tour";
import { world } from "../../lib/world";
import { profile } from "../../data/resume";

export type AvatarMode = "travel" | "talk" | "done";

type Props = {
  mode: AvatarMode;
  gesture: Gesture;
  speaking: boolean;
};

type Joint = THREE.Group | null;

/** Damped approach of one rotation axis toward a target angle. */
function ease(obj: Joint, axis: "x" | "y" | "z", target: number, k: number) {
  if (!obj) return;
  obj.rotation[axis] += (target - obj.rotation[axis]) * k;
}

/** Red suit fabric with a black web-line grid; on spheres it reads as a radial web. */
function makeWebTexture() {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, size);
    g.addColorStop(0, "#d4142f");
    g.addColorStop(1, "#a50d24");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = "rgba(10,6,12,0.85)";
    ctx.lineWidth = 2.2;
    const cols = 16;
    const rows = 12;
    for (let i = 0; i <= cols; i++) {
      const x = (i / cols) * size;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, size);
      ctx.stroke();
    }
    // slightly sagging cross-strands, like real web threads
    for (let j = 1; j < rows; j++) {
      const y = (j / rows) * size;
      ctx.beginPath();
      for (let i = 0; i < cols; i++) {
        const x0 = (i / cols) * size;
        const x1 = ((i + 1) / cols) * size;
        ctx.moveTo(x0, y);
        ctx.quadraticCurveTo((x0 + x1) / 2, y + 7, x1, y);
      }
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Where the head sits in profile.jpg (758x900): centre and half-extents in
 * photo pixels. The sphere's front hemisphere is projected orthographically
 * back onto the photo, so the face lands undistorted on the 3D head.
 */
const PHOTO_HEAD = { cx: 378, cy: 326, rx: 172, ry: 218 };
const HAIR = [20, 16, 20];

/**
 * Equirectangular head texture made from the profile photo. Front (+z, u=0.25)
 * is the face; wall pixels and the back of the head are filled with the
 * sampled skin tone and hair colour so the sphere reads as a real head.
 */
function makeFaceTexture(src: string) {
  const W = 512;
  const H = 256;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (!ctx) return tex;
  ctx.fillStyle = "#8a5a44";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = `rgb(${HAIR.join(",")})`;
  ctx.fillRect(0, 0, W, H * 0.45);

  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    const pc = document.createElement("canvas");
    pc.width = img.naturalWidth;
    pc.height = img.naturalHeight;
    const pctx = pc.getContext("2d", { willReadFrequently: true });
    if (!pctx) return;
    pctx.drawImage(img, 0, 0);
    const pw = pc.width;
    const ph = pc.height;
    const photo = pctx.getImageData(0, 0, pw, ph).data;
    const sx = pw / 758;
    const sy = ph / 900;

    // Average skin from both cheeks.
    let sr = 0, sg = 0, sb = 0, n = 0;
    for (const [x0, y0] of [[300, 400], [470, 400]]) {
      for (let y = y0; y < y0 + 30; y++)
        for (let x = x0; x < x0 + 30; x++) {
          const i = (Math.round(y * sy) * pw + Math.round(x * sx)) * 4;
          sr += photo[i]; sg += photo[i + 1]; sb += photo[i + 2]; n++;
        }
    }
    const skin = [sr / n, sg / n, sb / n];
    const isWall = (r: number, g: number, b: number) => r > 170 && g > 160 && Math.abs(r - g) < 28 && r - b > 15;

    const out = ctx.createImageData(W, H);
    const d = out.data;
    for (let py = 0; py < H; py++) {
      const lat = Math.PI / 2 - ((py + 0.5) / H) * Math.PI;
      for (let px = 0; px < W; px++) {
        const lon = ((px + 0.5) / W - 0.25) * Math.PI * 2;
        const cl = Math.cos(lat);
        const front = Math.cos(lon) * cl; // z on the unit sphere
        // Base: hair on the crown and back, skin low on the back (neck).
        const hairAmt = Math.min(1, Math.max(0, (lat + 0.15) / 0.35));
        let r = skin[0] * (1 - hairAmt) + HAIR[0] * hairAmt;
        let gg = skin[1] * (1 - hairAmt) + HAIR[1] * hairAmt;
        let b = skin[2] * (1 - hairAmt) + HAIR[2] * hairAmt;
        if (front > 0) {
          const x = (PHOTO_HEAD.cx + PHOTO_HEAD.rx * Math.sin(lon) * cl) * sx;
          const y = (PHOTO_HEAD.cy - PHOTO_HEAD.ry * Math.sin(lat)) * sy;
          const xi = Math.min(pw - 1, Math.max(0, Math.round(x)));
          const yi = Math.min(ph - 1, Math.max(0, Math.round(y)));
          const i = (yi * pw + xi) * 4;
          let pr = photo[i], pg = photo[i + 1], pb = photo[i + 2];
          if (isWall(pr, pg, pb)) {
            // Behind the jawline the photo shows wall: use skin (or hair up top).
            pr = r; pg = gg; pb = b;
          }
          // Feather into the base colour toward the silhouette.
          const w = Math.min(1, front / 0.25);
          r = r * (1 - w) + pr * w;
          gg = gg * (1 - w) + pg * w;
          b = b * (1 - w) + pb * w;
        }
        const o = (py * W + px) * 4;
        d[o] = r; d[o + 1] = gg; d[o + 2] = b; d[o + 3] = 255;
      }
    }
    ctx.putImageData(out, 0, 0);
    tex.needsUpdate = true;
  };
  img.src = src;
  return tex;
}

const PIVOT = new THREE.Vector3(0.37, 2.5, 0);

/**
 * An original web-slinging hero guide, built entirely from primitives:
 * web-patterned red suit with blue panels, and the mask off: the head wears
 * the face from profile.jpg. It swings
 * on a web line between chapters and shoots a web strand when it points.
 * All motion is procedural, so there's no model or animation file to load.
 * Swap in a rigged .glb via profile.avatarModelUrl for a real likeness.
 */
export default function ProceduralAvatar({ mode, gesture, speaking }: Props) {
  const root = useRef<THREE.Group>(null);
  const swing = useRef<THREE.Group>(null);
  const hips = useRef<THREE.Group>(null);
  const torso = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const armA = useRef<THREE.Group>(null); // screen-left arm
  const elbowA = useRef<THREE.Group>(null);
  const armB = useRef<THREE.Group>(null); // screen-right arm (faces the content)
  const elbowB = useRef<THREE.Group>(null);
  const legA = useRef<THREE.Group>(null);
  const kneeA = useRef<THREE.Group>(null);
  const legB = useRef<THREE.Group>(null);
  const kneeB = useRef<THREE.Group>(null);
  const swingLine = useRef<THREE.Mesh>(null);
  const shotLine = useRef<THREE.Mesh>(null);
  const beam = useRef<THREE.MeshBasicMaterial>(null);
  const born = useRef<number | null>(null);
  const shotStart = useRef(0);

  const m = useMemo(() => {
    const web = makeWebTexture();
    return {
      web: new THREE.MeshStandardMaterial({ map: web, roughness: 0.55, metalness: 0.05 }),
      blue: new THREE.MeshStandardMaterial({ color: "#1d3fb8", roughness: 0.45, metalness: 0.15 }),
      face: (() => {
        const map = makeFaceTexture(profile.photoUrl);
        // The photo already carries its own shading; a little self-light keeps
        // the face true to life under the coloured rim lights.
        return new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: "#ffffff", emissiveIntensity: 0.45, roughness: 0.85 });
      })(),
      thread: new THREE.MeshBasicMaterial({ color: "#f4f1e8", transparent: true, opacity: 0.9 }),
    };
  }, []);

  const g = useMemo(
    () => ({
      chest: new THREE.CapsuleGeometry(0.27, 0.3, 6, 18),
      waist: new THREE.CapsuleGeometry(0.235, 0.16, 6, 18),
      belt: new THREE.TorusGeometry(0.24, 0.035, 8, 32),
      neck: new THREE.CylinderGeometry(0.09, 0.11, 0.14, 14),
      head: new THREE.SphereGeometry(0.235, 40, 30),
      upper: new THREE.CapsuleGeometry(0.075, 0.26, 4, 12),
      fore: new THREE.CapsuleGeometry(0.068, 0.24, 4, 12),
      thigh: new THREE.CapsuleGeometry(0.095, 0.3, 4, 12),
      shin: new THREE.CapsuleGeometry(0.085, 0.3, 4, 12),
      hand: new THREE.SphereGeometry(0.08, 16, 12),
      foot: new THREE.CapsuleGeometry(0.075, 0.16, 4, 10),
      shoulder: new THREE.SphereGeometry(0.1, 16, 12),
      thread: new THREE.CylinderGeometry(0.02, 0.02, 1, 6),
    }),
    []
  );

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const k = 1 - Math.exp(-9 * delta);
    if (born.current === null) born.current = t;
    const age = t - born.current;

    // Entrance: drop in on a web line and land.
    if (root.current) {
      const s = Math.min(1, age / 0.9);
      const pop = 1 - Math.pow(1 - s, 3);
      root.current.scale.setScalar(0.001 + pop);
    }
    if (beam.current) beam.current.opacity = Math.max(0, 0.45 - age * 0.35);

    let rootY = 0.12;
    let swingZ = 0;
    let hipY = 1;
    let lean = 0;
    let headX = Math.sin(t * 1.3) * 0.03;
    let headY = world.pointer.x * 0.35;
    let headZ = 0;
    let aX = Math.sin(t * 1.6) * 0.05, aZ = -0.12, eA = -0.15, eAz = 0;
    let bX = Math.sin(t * 1.6 + 1) * 0.05, bZ = 0.12, eB = -0.15, eBz = 0;
    let lA = 0, kA = 0, lB = 0, kB = 0;
    let swinging = false;
    let shooting = false;

    if (mode === "travel") {
      // Web-swing: hang from the right hand and pendulum across the frame.
      swinging = true;
      rootY = 0.9;
      swingZ = Math.sin(t * 2.4) * 0.42;
      lean = 0.1;
      headY = 0.2;
      headX = -0.15;
      bZ = Math.PI - 0.02;
      eB = 0;
      aZ = -1.35 + Math.sin(t * 2.4) * 0.25;
      eA = -0.4;
      lA = -0.75;
      kA = 1.35;
      lB = -0.25;
      kB = 0.55;
    } else if (mode === "done" || gesture === "celebrate") {
      hipY = 1 + Math.abs(Math.sin(t * 4.5)) * 0.14;
      aZ = -2.65 + Math.sin(t * 9) * 0.15;
      bZ = 2.65 - Math.sin(t * 9) * 0.15;
      eAz = -0.3;
      eBz = 0.3;
      eA = eB = 0;
      kA = kB = Math.abs(Math.sin(t * 4.5)) * 0.3;
      lA = lB = -kA * 0.5;
    } else if (gesture === "wave") {
      bZ = 2.55;
      eB = 0;
      eBz = 0.25 + Math.sin(t * 9) * 0.45;
      headZ = -0.08;
      // hero stance
      lA = -0.1;
      lB = 0.15;
    } else if (gesture === "point") {
      // Shoot a web strand toward the content.
      shooting = true;
      rootY = 0.3;
      bZ = 1.5;
      bX = -0.3;
      eB = 0;
      headY = 0.45;
      aZ = -0.5;
      eA = -1.2;
    } else if (gesture === "think") {
      aX = -0.55;
      aZ = -0.1;
      eA = -2.3;
      bZ = 0.55;
      eB = -0.6;
      eBz = 0.9;
      headZ = 0.14;
      headX = 0.1;
    } else {
      // talk: open-handed explanatory gestures
      aX = -0.3 + Math.sin(t * 2.2) * 0.15;
      aZ = -0.3;
      eA = -1.05 + Math.sin(t * 3.1) * 0.15;
      bX = -0.25 + Math.sin(t * 2.6 + 1.3) * 0.18;
      bZ = 0.3;
      eB = -0.95 + Math.sin(t * 2.9 + 0.5) * 0.18;
      headX = Math.sin(t * 5) * 0.05;
    }

    if (speaking && mode !== "travel") headX += Math.sin(t * 9) * 0.025;

    ease(root.current, "y", rootY, k * 0.7);
    // Hang a little lower while swinging so the web line shows above the hand.
    if (root.current) root.current.position.y += ((swinging ? -0.55 : 0) - root.current.position.y) * k;
    ease(swing.current, "z", swingZ, k * 0.8);
    if (hips.current) hips.current.position.y += (hipY - hips.current.position.y) * k;
    ease(torso.current, "x", lean, k);
    ease(head.current, "x", headX, k);
    ease(head.current, "y", headY, k);
    ease(head.current, "z", headZ, k);
    ease(armA.current, "x", aX, k);
    ease(armA.current, "z", aZ, k);
    ease(elbowA.current, "x", eA, k);
    ease(elbowA.current, "z", eAz, k);
    ease(armB.current, "x", bX, k);
    ease(armB.current, "z", bZ, k);
    ease(elbowB.current, "x", eB, k);
    ease(elbowB.current, "z", eBz, k);
    ease(legA.current, "x", lA, k);
    ease(kneeA.current, "x", kA, k);
    ease(legB.current, "x", lB, k);
    ease(kneeB.current, "x", kB, k);

    if (torso.current) torso.current.scale.y = 1 + Math.sin(t * 2.2) * 0.012;

    // Web line held while swinging: grows up out of frame.
    if (swingLine.current) {
      const target = swinging ? 4 : 0.001;
      const sy = swingLine.current.scale.y + (target - swingLine.current.scale.y) * k;
      swingLine.current.scale.y = sy;
      swingLine.current.position.y = sy / 2;
      swingLine.current.visible = sy > 0.02;
    }

    // Web strand shot from the pointing hand: fires, holds, refires.
    if (shotLine.current) {
      if (!shooting) shotStart.current = t;
      const since = t - shotStart.current;
      const cycle = since % 3.2;
      const len = shooting ? Math.min(3.2, cycle * 9) : 0.001;
      shotLine.current.scale.y = len;
      shotLine.current.position.y = -0.38 - len / 2;
      shotLine.current.visible = shooting && since > 0.35;
    }
  });

  const arm = (side: -1 | 1, shoulder: typeof armA, elbow: typeof elbowA, withShot = false) => (
    <group ref={shoulder} position={[0.37 * side, 0.68, 0]}>
      <mesh geometry={g.shoulder} material={m.web} />
      <mesh geometry={g.upper} material={m.blue} position={[0, -0.19, 0]} />
      <group ref={elbow} position={[0, -0.4, 0]}>
        <mesh geometry={g.fore} material={m.web} position={[0, -0.18, 0]} />
        <mesh geometry={g.hand} material={m.web} position={[0, -0.37, 0]} />
        {withShot && <mesh ref={shotLine} geometry={g.thread} material={m.thread} visible={false} />}
      </group>
    </group>
  );

  const leg = (side: -1 | 1, hip: typeof legA, knee: typeof kneeA) => (
    <group ref={hip} position={[0.14 * side, 0, 0]}>
      <mesh geometry={g.thigh} material={m.blue} position={[0, -0.24, 0]} />
      <group ref={knee} position={[0, -0.5, 0]}>
        <mesh geometry={g.shin} material={m.web} position={[0, -0.2, 0]} />
        <mesh geometry={g.foot} material={m.web} position={[0, -0.44, 0.06]} rotation-x={Math.PI / 2} />
      </group>
    </group>
  );

  return (
    <group>
      {/* landing pad + entrance flash */}
      <mesh rotation-x={-Math.PI / 2} position-y={0.005}>
        <ringGeometry args={[0.45, 0.6, 48]} />
        <meshBasicMaterial color="#e4123a" transparent opacity={0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.6, 48]} />
        <meshBasicMaterial color="#1f6fff" transparent opacity={0.2} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh position-y={1.3}>
        <cylinderGeometry args={[0.5, 0.6, 2.6, 32, 1, true]} />
        <meshBasicMaterial
          ref={beam}
          color="#e4123a"
          transparent
          opacity={0.45}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      <group ref={root} rotation-y={0.12}>
        {/* Everything hangs from the swing pivot (the raised right hand). */}
        <group ref={swing} position={PIVOT.toArray()}>
          <mesh ref={swingLine} geometry={g.thread} material={m.thread} visible={false} />
          <group position={PIVOT.clone().negate().toArray()}>
            <group ref={hips} position={[0, 1, 0]}>
              {leg(-1, legA, kneeA)}
              {leg(1, legB, kneeB)}
              <group ref={torso}>
                <mesh geometry={g.waist} material={m.blue} position={[0, 0.14, 0]} />
                <mesh geometry={g.belt} material={m.web} rotation-x={Math.PI / 2} position={[0, 0.06, 0]} />
                <mesh geometry={g.chest} material={m.web} position={[0, 0.48, 0]} scale={[1.05, 1, 0.82]} />
                {arm(-1, armA, elbowA)}
                {arm(1, armB, elbowB, true)}
                <mesh geometry={g.neck} material={m.web} position={[0, 0.82, 0]} />
                {/* Oversized "mask-off" head wearing the real face, so it reads on phones. */}
                <group ref={head} position={[0, 0.88, 0]} scale={1.4}>
                  <mesh geometry={g.head} material={m.face} position={[0, 0.27, 0]} scale={[1, 1.22, 0.98]} />
                </group>
              </group>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}
