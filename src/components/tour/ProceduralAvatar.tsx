import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { Gesture } from "../../lib/tour";
import { world } from "../../lib/world";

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

/**
 * A stylised "digital twin" tour guide built entirely from primitives:
 * helmet with a glowing visor, armoured torso, articulated arms and legs.
 * All motion is procedural, so there's no model or animation file to load.
 * Swap in a rigged .glb via profile.avatarModelUrl for a real likeness.
 */
export default function ProceduralAvatar({ mode, gesture, speaking }: Props) {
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
  const visor = useRef<THREE.MeshStandardMaterial>(null);
  const beam = useRef<THREE.MeshBasicMaterial>(null);
  const born = useRef<number | null>(null);

  const m = useMemo(
    () => ({
      suit: new THREE.MeshStandardMaterial({ color: "#151c2e", metalness: 0.55, roughness: 0.38 }),
      armor: new THREE.MeshStandardMaterial({ color: "#d3123a", metalness: 0.45, roughness: 0.28 }),
      helmet: new THREE.MeshStandardMaterial({ color: "#0d1220", metalness: 0.85, roughness: 0.2 }),
      light: new THREE.MeshStandardMaterial({ color: "#eeeae0", metalness: 0.1, roughness: 0.5 }),
      joint: new THREE.MeshStandardMaterial({ color: "#4de3ff", emissive: "#4de3ff", emissiveIntensity: 1.6 }),
    }),
    []
  );

  const g = useMemo(
    () => ({
      torso: new THREE.CapsuleGeometry(0.27, 0.42, 6, 16),
      chest: new THREE.CapsuleGeometry(0.2, 0.18, 6, 16),
      belt: new THREE.TorusGeometry(0.255, 0.04, 8, 32),
      head: new THREE.SphereGeometry(0.24, 32, 24),
      // phi = π/2 faces +z, so centre the visor's arc there
      visor: new THREE.SphereGeometry(0.245, 32, 16, Math.PI * 0.18, Math.PI * 0.64, Math.PI * 0.32, Math.PI * 0.3),
      upper: new THREE.CapsuleGeometry(0.075, 0.26, 4, 12),
      fore: new THREE.CapsuleGeometry(0.068, 0.24, 4, 12),
      thigh: new THREE.CapsuleGeometry(0.095, 0.3, 4, 12),
      shin: new THREE.CapsuleGeometry(0.085, 0.3, 4, 12),
      hand: new THREE.SphereGeometry(0.085, 16, 12),
      foot: new THREE.BoxGeometry(0.17, 0.1, 0.3),
      jointBall: new THREE.SphereGeometry(0.06, 12, 8),
      antenna: new THREE.SphereGeometry(0.035, 10, 8),
    }),
    []
  );

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const k = 1 - Math.exp(-9 * delta);
    if (born.current === null) born.current = t;
    const age = t - born.current;

    // Entrance: materialise out of a light beam.
    if (root.current) {
      const s = Math.min(1, age / 0.9);
      const pop = 1 - Math.pow(1 - s, 3);
      root.current.scale.setScalar(0.001 + pop);
    }
    if (beam.current) beam.current.opacity = Math.max(0, 0.6 - age * 0.45) + (mode === "travel" ? 0.08 : 0);

    // Defaults (neutral pose), overridden per mode below.
    let rootY = 0.35;
    let hipY = 1;
    let lean = 0;
    let headX = Math.sin(t * 1.3) * 0.03;
    let headY = world.pointer.x * 0.35;
    let headZ = 0;
    let aX = Math.sin(t * 1.6) * 0.05, aZ = -0.12, eA = -0.15, eAz = 0;
    let bX = Math.sin(t * 1.6 + 1) * 0.05, bZ = 0.12, eB = -0.15, eBz = 0;
    let lA = 0, kA = 0, lB = 0, kB = 0;

    if (mode === "travel") {
      const w = t * 7.5;
      rootY = 1.05;
      hipY = 1 + Math.abs(Math.sin(w)) * 0.05;
      lean = 0.12;
      headY = 0;
      lA = -Math.sin(w) * 0.55;
      lB = Math.sin(w) * 0.55;
      kA = Math.max(0, Math.sin(w)) * 0.95 + 0.08;
      kB = Math.max(0, -Math.sin(w)) * 0.95 + 0.08;
      aX = Math.sin(w) * 0.6;
      bX = -Math.sin(w) * 0.6;
      eA = eB = -0.45;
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
    } else if (gesture === "point") {
      rootY = 0.5;
      bZ = 1.45;
      bX = -0.35;
      eB = -0.1;
      headY = 0.45;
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
    if (visor.current) {
      const talkPulse = speaking ? 1.4 + Math.abs(Math.sin(t * 14)) * 1.6 : 1.5 + Math.sin(t * 2) * 0.3;
      visor.current.emissiveIntensity += (talkPulse - visor.current.emissiveIntensity) * 0.3;
    }
  });

  const arm = (side: -1 | 1, shoulder: typeof armA, elbow: typeof elbowA) => (
    <group ref={shoulder} position={[0.37 * side, 0.68, 0]}>
      <mesh geometry={g.jointBall} material={m.joint} scale={1.15} />
      <mesh geometry={g.upper} material={m.suit} position={[0, -0.19, 0]} />
      <group ref={elbow} position={[0, -0.4, 0]}>
        <mesh geometry={g.jointBall} material={m.joint} scale={0.9} />
        <mesh geometry={g.fore} material={m.armor} position={[0, -0.18, 0]} />
        <mesh geometry={g.hand} material={m.light} position={[0, -0.38, 0]} />
      </group>
    </group>
  );

  const leg = (side: -1 | 1, hip: typeof legA, knee: typeof kneeA) => (
    <group ref={hip} position={[0.14 * side, 0, 0]}>
      <mesh geometry={g.thigh} material={m.suit} position={[0, -0.24, 0]} />
      <group ref={knee} position={[0, -0.5, 0]}>
        <mesh geometry={g.jointBall} material={m.joint} />
        <mesh geometry={g.shin} material={m.armor} position={[0, -0.22, 0]} />
        <mesh geometry={g.foot} material={m.light} position={[0, -0.45, 0.05]} />
      </group>
    </group>
  );

  return (
    <group>
      {/* hologram pad + entrance beam */}
      <mesh rotation-x={-Math.PI / 2} position-y={0.005}>
        <ringGeometry args={[0.45, 0.62, 48]} />
        <meshBasicMaterial color="#4de3ff" transparent opacity={0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.62, 48]} />
        <meshBasicMaterial color="#1f6fff" transparent opacity={0.18} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh position-y={1.3}>
        <cylinderGeometry args={[0.55, 0.62, 2.6, 32, 1, true]} />
        <meshBasicMaterial
          ref={beam}
          color="#4de3ff"
          transparent
          opacity={0.6}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      <group ref={root} rotation-y={0.35}>
        <group ref={hips} position={[0, 1, 0]}>
          {leg(-1, legA, kneeA)}
          {leg(1, legB, kneeB)}
          <group ref={torso}>
            <mesh geometry={g.belt} material={m.helmet} rotation-x={Math.PI / 2} position={[0, 0.05, 0]} />
            <mesh geometry={g.torso} material={m.suit} position={[0, 0.4, 0]} />
            <mesh geometry={g.chest} material={m.armor} position={[0, 0.52, 0.11]} scale={[1.15, 1, 0.75]} />
            <mesh geometry={g.jointBall} material={m.joint} position={[0, 0.55, 0.27]} scale={0.7} />
            {arm(-1, armA, elbowA)}
            {arm(1, armB, elbowB)}
            <group ref={head} position={[0, 0.88, 0]}>
              <mesh geometry={g.head} material={m.helmet} position={[0, 0.14, 0]} />
              <mesh position={[0, 0.14, 0]} geometry={g.visor}>
                <meshStandardMaterial
                  ref={visor}
                  color="#4de3ff"
                  emissive="#4de3ff"
                  emissiveIntensity={1.5}
                  metalness={0.2}
                  roughness={0.15}
                  side={THREE.DoubleSide}
                />
              </mesh>
              <mesh geometry={g.antenna} material={m.joint} position={[0.17, 0.38, 0]} />
              <mesh position={[0.17, 0.3, 0]}>
                <cylinderGeometry args={[0.012, 0.012, 0.14, 6]} />
                <meshStandardMaterial color="#9aa4bf" metalness={0.8} roughness={0.3} />
              </mesh>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}
