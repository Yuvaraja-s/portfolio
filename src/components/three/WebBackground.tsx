import { Suspense, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useIsMobile } from "../../hooks/useIsMobile";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";

type Point3 = [number, number, number];

function buildWeb(spokeCount: number, ringCount: number, radius: number) {
  const spokes: Point3[][] = [];
  for (let s = 0; s < spokeCount; s++) {
    const angle = (s / spokeCount) * Math.PI * 2;
    spokes.push([
      [0, 0, 0],
      [Math.cos(angle) * radius, Math.sin(angle) * radius, 0],
    ]);
  }

  const rings: Point3[][] = [];
  for (let r = 1; r <= ringCount; r++) {
    const frac = r / ringCount;
    const points: Point3[] = [];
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

function getScrollProgress() {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  return max > 0 ? THREE.MathUtils.clamp(window.scrollY / max, 0, 1) : 0;
}

/**
 * A single thin line, built from native BufferGeometry — no drei dependency.
 * Rendered via `<primitive>` rather than the JSX `<line>` intrinsic: @types/react
 * already declares `line` for SVG, so the R3F (THREE.Line) augmentation loses
 * that naming collision under TypeScript.
 */
function WebLine({ points, color, opacity }: { points: Point3[]; color: string; opacity: number }) {
  const lineObject = useMemo(() => {
    const geom = new THREE.BufferGeometry();
    const flat = new Float32Array(points.length * 3);
    points.forEach(([x, y, z], i) => {
      flat[i * 3] = x;
      flat[i * 3 + 1] = y;
      flat[i * 3 + 2] = z;
    });
    geom.setAttribute("position", new THREE.BufferAttribute(flat, 3));
    const material = new THREE.LineBasicMaterial({ color, transparent: true, opacity });
    return new THREE.Line(geom, material);
  }, [points, color, opacity]);

  return <primitive object={lineObject} />;
}

/** The core web mesh: idle spin + mouse parallax + scroll-linked rotation. */
function WebMesh() {
  const group = useRef<THREE.Group>(null);
  const idleRotation = useRef(0);
  const { spokes, rings } = useMemo(() => buildWeb(14, 7, 8), []);

  useFrame((state, delta) => {
    const g = group.current;
    if (!g) return;
    idleRotation.current += delta * 0.02;
    const scrollProgress = getScrollProgress();
    g.rotation.z = idleRotation.current + scrollProgress * 1.4;
    const { x, y } = state.pointer;
    g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, y * 0.15, 0.03);
    g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, x * 0.2 + scrollProgress * 0.6, 0.03);
  });

  return (
    <group ref={group} position={[0, 0, -4]}>
      {spokes.map((pts, i) => (
        <WebLine key={`spoke-${i}`} points={pts} color={i % 2 === 0 ? "#e4123a" : "#1f6fff"} opacity={0.32} />
      ))}
      {rings.map((pts, i) => (
        <WebLine key={`ring-${i}`} points={pts} color="#4de3ff" opacity={0.16} />
      ))}
    </group>
  );
}

function buildParticlePositions(count: number, bounds: Point3) {
  const arr = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    arr[i * 3] = (Math.random() - 0.5) * bounds[0];
    arr[i * 3 + 1] = (Math.random() - 0.5) * bounds[1];
    arr[i * 3 + 2] = (Math.random() - 0.5) * bounds[2] - 2;
  }
  return arr;
}

/** Drifting particle field — a lightweight native Points cloud instead of drei's Sparkles. */
function Particles() {
  const ref = useRef<THREE.Points>(null);
  const positions = useMemo(() => buildParticlePositions(110, [16, 9, 6]), []);

  useFrame((state, delta) => {
    const p = ref.current;
    if (!p) return;
    p.rotation.y += delta * 0.015;
    p.position.y = Math.sin(state.clock.elapsedTime * 0.15) * 0.3;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#4de3ff" size={0.045} transparent opacity={0.55} sizeAttenuation depthWrite={false} />
    </points>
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
          {!isMobile && <Particles />}
        </Suspense>
      </Canvas>
    </div>
  );
}
