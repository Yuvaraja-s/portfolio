import { Suspense, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Line, Sparkles } from "@react-three/drei";
import * as THREE from "three";
import { useIsMobile } from "../../hooks/useIsMobile";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";

function buildWeb(spokeCount: number, ringCount: number, radius: number) {
  const spokes: [number, number, number][][] = [];
  for (let s = 0; s < spokeCount; s++) {
    const angle = (s / spokeCount) * Math.PI * 2;
    spokes.push([
      [0, 0, 0],
      [Math.cos(angle) * radius, Math.sin(angle) * radius, 0],
    ]);
  }

  const rings: [number, number, number][][] = [];
  for (let r = 1; r <= ringCount; r++) {
    const frac = r / ringCount;
    const points: [number, number, number][] = [];
    for (let s = 0; s <= spokeCount; s++) {
      const angle = (s / spokeCount) * Math.PI * 2;
      const wobble = 1 + Math.sin(s * 1.7 + r) * 0.03;
      points.push([
        Math.cos(angle) * radius * frac * wobble,
        Math.sin(angle) * radius * frac * wobble,
        0,
      ]);
    }
    rings.push(points);
  }

  return { spokes, rings };
}

function WebMesh() {
  const group = useRef<THREE.Group>(null);
  const { spokes, rings } = useMemo(() => buildWeb(14, 7, 8), []);

  useFrame((state, delta) => {
    const g = group.current;
    if (!g) return;
    g.rotation.z += delta * 0.02;
    const { x, y } = state.pointer;
    g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, y * 0.15, 0.03);
    g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, x * 0.2, 0.03);
  });

  return (
    <group ref={group} position={[0, 0, -4]}>
      {spokes.map((pts, i) => (
        <Line
          key={`spoke-${i}`}
          points={pts}
          color={i % 2 === 0 ? "#e4123a" : "#1f6fff"}
          lineWidth={1}
          transparent
          opacity={0.32}
        />
      ))}
      {rings.map((pts, i) => (
        <Line key={`ring-${i}`} points={pts} color="#4de3ff" lineWidth={1} transparent opacity={0.16} />
      ))}
    </group>
  );
}

function StaticBackdrop() {
  return (
    <div
      className="fixed inset-0 -z-10 bg-ink-950"
      style={{
        backgroundImage:
          "radial-gradient(circle at 28% 22%, rgba(228,18,58,0.16), transparent 45%), radial-gradient(circle at 76% 72%, rgba(31,111,255,0.2), transparent 50%)",
      }}
    />
  );
}

export default function WebBackground() {
  const isMobile = useIsMobile();
  const reducedMotion = usePrefersReducedMotion();

  if (reducedMotion) return <StaticBackdrop />;

  return (
    <div className="fixed inset-0 -z-10">
      <Canvas
        dpr={[1, isMobile ? 1.25 : 1.75]}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        camera={{ position: [0, 0, 6], fov: 55 }}
      >
        <color attach="background" args={["#05070d"]} />
        <Suspense fallback={null}>
          <WebMesh />
          {!isMobile && (
            <Sparkles count={110} scale={[14, 8, 6]} size={1.4} speed={0.25} color="#4de3ff" opacity={0.45} />
          )}
        </Suspense>
      </Canvas>
    </div>
  );
}
