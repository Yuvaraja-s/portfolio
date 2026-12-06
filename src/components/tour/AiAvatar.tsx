import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { Gesture } from "../../lib/tour";
import { world } from "../../lib/world";
import type { AvatarMode } from "./AvatarStage";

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

/** Maroon shirt fabric with a fine chevron weave, like the one in the photo. */
function makeShirtTexture() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#7a2f4c";
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = "rgba(20,18,18,0.45)";
    ctx.lineWidth = 2;
    const step = 16;
    for (let y = 0; y < size + step; y += step / 2) {
      ctx.beginPath();
      for (let x = 0; x <= size; x += step) {
        ctx.lineTo(x, y + ((x / step) % 2 === 0 ? 0 : step / 3));
      }
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * The tour guide: a stylised 3D take on Yuvaraja (dark swept hair, short
 * beard, maroon shirt, jeans) with holographic "AI" touches: glowing irises,
 * an earpiece, a scan ring and a hover pad. Every pose is procedural, so
 * there's no model or animation file to download.
 */
export default function AiAvatar({ mode, gesture, speaking }: Props) {
  const root = useRef<THREE.Group>(null);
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
  const eyes = useRef<THREE.Group>(null);
  const mouth = useRef<THREE.Mesh>(null);
  const scan = useRef<THREE.Mesh>(null);
  const scanMat = useRef<THREE.MeshBasicMaterial>(null);
  const jets = useRef<THREE.Group>(null);
  const beam = useRef<THREE.MeshBasicMaterial>(null);
  const born = useRef<number | null>(null);

  const m = useMemo(
    () => ({
      skin: new THREE.MeshStandardMaterial({ color: "#e8232e", roughness: 0.62 }),
      lip: new THREE.MeshStandardMaterial({ color: "#7c4340", roughness: 0.5 }),
      hair: new THREE.MeshStandardMaterial({ color: "#131212", roughness: 0.75 }),
      beard: new THREE.MeshStandardMaterial({ color: "#3d3735", roughness: 0.95 }),
      goatee: new THREE.MeshStandardMaterial({ color: "#1a1416", roughness: 0.95 }),
      shirt: new THREE.MeshStandardMaterial({ map: makeShirtTexture(), roughness: 0.8 }),
      jeans: new THREE.MeshStandardMaterial({ color: "#292625", roughness: 0.85 }),
      belt: new THREE.MeshStandardMaterial({ color: "#131212", roughness: 0.5, metalness: 0.3 }),
      shoe: new THREE.MeshStandardMaterial({ color: "#eeeae2", roughness: 0.55 }),
      sole: new THREE.MeshStandardMaterial({ color: "#2e2c2c", roughness: 0.7 }),
      sclera: new THREE.MeshStandardMaterial({ color: "#f3efe9", roughness: 0.3 }),
      iris: new THREE.MeshStandardMaterial({ color: "#211d1b", roughness: 0.2 }),
      glow: new THREE.MeshBasicMaterial({ color: "#ffc21a" }),
    }),
    []
  );

  const g = useMemo(
    () => ({
      chest: new THREE.CapsuleGeometry(0.25, 0.3, 6, 20),
      hem: new THREE.CylinderGeometry(0.255, 0.245, 0.12, 24),
      pelvis: new THREE.CapsuleGeometry(0.22, 0.08, 6, 18),
      belt: new THREE.TorusGeometry(0.225, 0.022, 8, 32),
      collar: new THREE.CylinderGeometry(0.105, 0.16, 0.08, 20, 1, true),
      neck: new THREE.CylinderGeometry(0.075, 0.085, 0.16, 16),
      head: new THREE.SphereGeometry(0.2, 40, 30),
      // Hair: crown cap, back of the head, and a swept quiff on top.
      hairCap: new THREE.SphereGeometry(0.212, 36, 18, 0, Math.PI * 2, 0, Math.PI * 0.4),
      hairBack: new THREE.SphereGeometry(0.21, 30, 18, Math.PI * 0.9, Math.PI * 1.2, 0, Math.PI * 0.62),
      quiff: new THREE.SphereGeometry(0.12, 24, 14),
      // Beard follows the jawline around the front of the lower face.
      beard: new THREE.SphereGeometry(0.203, 36, 12, Math.PI * 0.5 - 0.95, 1.9, Math.PI * 0.7, Math.PI * 0.2),
      goatee: new THREE.SphereGeometry(0.206, 20, 10, Math.PI * 0.5 - 0.4, 0.8, Math.PI * 0.74, Math.PI * 0.2),
      ear: new THREE.SphereGeometry(0.045, 14, 10),
      eye: new THREE.SphereGeometry(1, 20, 14),
      nose: new THREE.SphereGeometry(0.03, 14, 10),
      mouth: new THREE.CapsuleGeometry(0.011, 0.05, 4, 8),
      brow: new THREE.CapsuleGeometry(0.011, 0.055, 4, 8),
      upper: new THREE.CapsuleGeometry(0.07, 0.26, 4, 12),
      fore: new THREE.CapsuleGeometry(0.062, 0.24, 4, 12),
      cuff: new THREE.CylinderGeometry(0.066, 0.066, 0.04, 14),
      hand: new THREE.SphereGeometry(0.068, 16, 12),
      thumb: new THREE.CapsuleGeometry(0.022, 0.05, 4, 8),
      thigh: new THREE.CapsuleGeometry(0.098, 0.32, 4, 12),
      shin: new THREE.CapsuleGeometry(0.084, 0.32, 4, 12),
      shoe: new THREE.CapsuleGeometry(0.075, 0.16, 4, 10),
      shoulder: new THREE.SphereGeometry(0.085, 16, 12),
      badge: new THREE.CircleGeometry(0.03, 6),
      jet: new THREE.ConeGeometry(0.07, 0.35, 16, 1, true),
    }),
    []
  );

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const k = 1 - Math.exp(-9 * delta);
    if (born.current === null) born.current = t;
    const age = t - born.current;

    // Entrance: materialise out of the hologram beam.
    if (root.current) {
      const s = Math.min(1, age / 0.9);
      root.current.scale.setScalar(0.001 + (1 - Math.pow(1 - s, 3)));
    }
    if (beam.current) beam.current.opacity = Math.max(0, 0.4 - age * 0.3);

    let rootY = 0.15;
    let lift = 0;
    let tilt = 0;
    let hipY = 1;
    let lean = 0;
    let headX = Math.sin(t * 1.3) * 0.03;
    let headY = world.pointer.x * 0.35;
    let headZ = 0;
    let aX = Math.sin(t * 1.6) * 0.05, aZ = -0.1, eA = -0.15, eAz = 0;
    let bX = Math.sin(t * 1.6 + 1) * 0.05, bZ = 0.1, eB = -0.15, eBz = 0;
    let lA = 0, kA = 0, lB = 0, kB = 0;
    let flying = false;

    if (mode === "travel") {
      // Hover-glide between chapters: lift off, lean into the move.
      flying = true;
      lift = 0.32 + Math.sin(t * 3) * 0.05;
      rootY = 0.5;
      tilt = -0.14;
      lean = 0.18;
      headX = -0.12;
      headY = 0.25;
      aX = 0.35;
      aZ = -0.32;
      eA = -0.2;
      bX = 0.35;
      bZ = 0.32;
      eB = -0.2;
      lA = 0.1;
      kA = 0.35;
      lB = -0.15;
      kB = 0.5;
    } else if (mode === "done" || gesture === "celebrate") {
      hipY = 1 + Math.abs(Math.sin(t * 4.5)) * 0.12;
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
      lB = 0.08;
    } else if (gesture === "point") {
      rootY = 0.4;
      bZ = 1.45;
      bX = -0.3;
      eB = 0;
      headY = 0.45;
      aZ = -0.25;
      eA = -0.5;
    } else if (gesture === "think") {
      aX = -0.55;
      aZ = -0.1;
      eA = -2.3;
      bZ = 0.4;
      eB = -0.6;
      eBz = 0.9;
      headZ = 0.12;
      headX = 0.1;
    } else {
      // talk: open-handed explanatory gestures
      aX = -0.3 + Math.sin(t * 2.2) * 0.15;
      aZ = -0.25;
      eA = -1.05 + Math.sin(t * 3.1) * 0.15;
      bX = -0.25 + Math.sin(t * 2.6 + 1.3) * 0.18;
      bZ = 0.25;
      eB = -0.95 + Math.sin(t * 2.9 + 0.5) * 0.18;
      headX = Math.sin(t * 5) * 0.04;
    }

    const talking = speaking && mode !== "travel";
    if (talking) headX += Math.sin(t * 9) * 0.02;

    ease(root.current, "y", rootY, k * 0.7);
    ease(root.current, "z", tilt, k * 0.6);
    if (root.current) root.current.position.y += (lift - root.current.position.y) * k * 0.6;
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

    if (torso.current) torso.current.scale.y = 1 + Math.sin(t * 2.2) * 0.01;

    // Blink, and move the mouth while talking.
    if (eyes.current) {
      const blink = Math.sin(t * 0.9) > 0.985 ? 0.1 : 1;
      eyes.current.scale.y += (blink - eyes.current.scale.y) * 0.5;
    }
    if (mouth.current) {
      const open = talking ? 1 + Math.abs(Math.sin(t * 13)) * 1.8 * (0.6 + 0.4 * Math.sin(t * 3.7)) : 1;
      mouth.current.scale.x += (open - mouth.current.scale.x) * 0.5;
    }

    // Hologram scan ring sweeping up the body.
    if (scan.current && scanMat.current) {
      const c = (t % 3.2) / 3.2;
      scan.current.position.y = 0.05 + c * 2.15;
      scanMat.current.opacity = Math.sin(c * Math.PI) * 0.55;
    }

    // Hover jets under the feet while gliding.
    if (jets.current) {
      const s = jets.current.scale.y + ((flying ? 1 : 0.001) - jets.current.scale.y) * k;
      jets.current.scale.set(1, s, 1);
      jets.current.visible = s > 0.02;
      jets.current.children.forEach((c, i) => (c.scale.y = 0.8 + Math.abs(Math.sin(t * 22 + i)) * 0.4));
    }
  });

  const arm = (side: -1 | 1, shoulder: typeof armA, elbow: typeof elbowA) => (
    <group ref={shoulder} position={[0.31 * side, 0.66, 0]}>
      <mesh geometry={g.shoulder} material={m.shirt} />
      <mesh geometry={g.upper} material={m.shirt} position={[0, -0.19, 0]} />
      <group ref={elbow} position={[0, -0.4, 0]}>
        <mesh geometry={g.fore} material={m.shirt} position={[0, -0.16, 0]} />
        <mesh geometry={g.cuff} material={m.shirt} position={[0, -0.31, 0]} />
        <mesh geometry={g.hand} material={m.skin} position={[0, -0.39, 0]} scale={[0.85, 1.15, 0.6]} />
        <mesh geometry={g.thumb} material={m.skin} position={[-0.05 * side, -0.36, 0.03]} rotation-z={0.6 * side} />
      </group>
    </group>
  );

  const leg = (side: -1 | 1, hip: typeof legA, knee: typeof kneeA) => (
    <group ref={hip} position={[0.12 * side, 0, 0]}>
      <mesh geometry={g.thigh} material={m.jeans} position={[0, -0.25, 0]} />
      <group ref={knee} position={[0, -0.52, 0]}>
        <mesh geometry={g.shin} material={m.jeans} position={[0, -0.21, 0]} />
        <mesh geometry={g.shoe} material={m.shoe} position={[0, -0.44, 0.06]} rotation-x={Math.PI / 2} />
        <mesh geometry={g.shoe} material={m.sole} position={[0, -0.475, 0.06]} rotation-x={Math.PI / 2} scale={[1.05, 1.02, 0.35]} />
      </group>
    </group>
  );

  const eye = (side: -1 | 1) => (
    <group position={[0.07 * side, 0.215, 0.182]}>
      <mesh geometry={g.eye} material={m.sclera} scale={[0.032, 0.022, 0.018]} />
      <mesh geometry={g.eye} material={m.iris} scale={[0.016, 0.017, 0.01]} position={[0, -0.002, 0.012]} />
      <mesh geometry={g.eye} material={m.sclera} scale={0.003} position={[0.004, 0.004, 0.021]} />
    </group>
  );

  return (
    <group>
      {/* hologram pad + entrance beam */}
      <mesh rotation-x={-Math.PI / 2} position-y={0.005}>
        <ringGeometry args={[0.42, 0.56, 64]} />
        <meshBasicMaterial color="#ffc21a" transparent opacity={0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.004}>
        <ringGeometry args={[0.6, 0.62, 64]} />
        <meshBasicMaterial color="#e8232e" transparent opacity={0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.56, 48]} />
        <meshBasicMaterial color="#e8232e" transparent opacity={0.2} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh position-y={1.2}>
        <cylinderGeometry args={[0.5, 0.58, 2.4, 32, 1, true]} />
        <meshBasicMaterial
          ref={beam}
          color="#ffc21a"
          transparent
          opacity={0.4}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      <mesh ref={scan} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.42, 0.006, 6, 64]} />
        <meshBasicMaterial ref={scanMat} color="#ffc21a" transparent opacity={0} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>

      <group ref={root} rotation-y={0.15}>
        <group ref={hips} position={[0, 1, 0]}>
          {leg(-1, legA, kneeA)}
          {leg(1, legB, kneeB)}
          <group ref={jets} position={[0, -1.03, 0.04]} visible={false}>
            {[-0.12, 0.12].map((x) => (
              <mesh key={x} geometry={g.jet} position={[x, -0.15, 0]} rotation-x={Math.PI}>
                <meshBasicMaterial color="#ffc21a" transparent opacity={0.6} blending={THREE.AdditiveBlending} depthWrite={false} />
              </mesh>
            ))}
          </group>
          <group ref={torso}>
            <mesh geometry={g.pelvis} material={m.jeans} position={[0, 0.04, 0]} scale={[1, 1, 0.8]} />
            <mesh geometry={g.belt} material={m.belt} rotation-x={Math.PI / 2} position={[0, 0.12, 0]} scale={[1, 0.8, 1]} />
            <mesh geometry={g.hem} material={m.shirt} position={[0, 0.2, 0]} scale={[1, 1, 0.78]} />
            <mesh geometry={g.chest} material={m.shirt} position={[0, 0.44, 0]} scale={[1.08, 1, 0.78]} />
            {/* AI badge */}
            <mesh geometry={g.badge} material={m.glow} position={[-0.13, 0.56, 0.2]} rotation-y={-0.25} />
            {arm(-1, armA, elbowA)}
            {arm(1, armB, elbowB)}
            <mesh geometry={g.collar} material={m.shirt} position={[0, 0.74, 0]} />
            <mesh geometry={g.neck} material={m.skin} position={[0, 0.8, 0]} />
            <group ref={head} position={[0, 0.86, 0]}>
              <group scale={[0.95, 1.1, 1]}>
                <mesh geometry={g.head} material={m.skin} position={[0, 0.2, 0]} />
                <mesh geometry={g.hairCap} material={m.hair} position={[0, 0.21, -0.004]} />
                <mesh geometry={g.hairBack} material={m.hair} position={[0, 0.2, -0.006]} />
                <mesh geometry={g.quiff} material={m.hair} position={[0.02, 0.37, 0.04]} scale={[1.45, 0.55, 1.2]} rotation-z={-0.12} />
                <mesh geometry={g.beard} material={m.beard} position={[0, 0.2, 0]} />
                <mesh geometry={g.goatee} material={m.goatee} position={[0, 0.2, 0]} />
              </group>
              {/* ears, earpiece */}
              <mesh geometry={g.ear} material={m.skin} position={[-0.19, 0.22, 0]} scale={[0.5, 1, 0.8]} />
              <mesh geometry={g.ear} material={m.skin} position={[0.19, 0.22, 0]} scale={[0.5, 1, 0.8]} />
              <mesh geometry={g.eye} material={m.glow} position={[0.205, 0.21, 0.01]} scale={0.016} />
              {/* face */}
              <group ref={eyes} position={[0, 0.215, 0]}>
                <group position={[0, -0.215, 0]}>
                  {eye(-1)}
                  {eye(1)}
                </group>
              </group>
              <mesh geometry={g.brow} material={m.hair} position={[-0.07, 0.262, 0.186]} rotation={[0, 0, Math.PI / 2 - 0.12]} />
              <mesh geometry={g.brow} material={m.hair} position={[0.07, 0.262, 0.186]} rotation={[0, 0, Math.PI / 2 + 0.12]} />
              <mesh geometry={g.nose} material={m.skin} position={[0, 0.175, 0.2]} scale={[0.85, 1.25, 1]} />
              <mesh geometry={g.mouth} material={m.goatee} position={[0, 0.134, 0.19]} rotation-z={Math.PI / 2} scale={[0.9, 1.1, 1]} />
              <mesh ref={mouth} geometry={g.mouth} material={m.lip} position={[0, 0.11, 0.186]} rotation-z={Math.PI / 2} />
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}
