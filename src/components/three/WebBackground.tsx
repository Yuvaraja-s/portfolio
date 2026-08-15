import { Suspense, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useIsMobile } from "../../hooks/useIsMobile";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";

const BG_COLOR = "#05070d";

function getScrollProgress() {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  return max > 0 ? THREE.MathUtils.clamp(window.scrollY / max, 0, 1) : 0;
}

function buildWebSegments(spokeCount: number, ringCount: number, radius: number) {
  const segments: number[] = [];

  for (let s = 0; s < spokeCount; s++) {
    const angle = (s / spokeCount) * Math.PI * 2;
    segments.push(0, 0, 0, Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
  }

  for (let r = 1; r <= ringCount; r++) {
    const frac = r / ringCount;
    for (let s = 0; s < spokeCount; s++) {
      const a1 = (s / spokeCount) * Math.PI * 2;
      const a2 = ((s + 1) / spokeCount) * Math.PI * 2;
      const w1 = 1 + Math.sin(s * 1.7 + r) * 0.04;
      const w2 = 1 + Math.sin((s + 1) * 1.7 + r) * 0.04;
      segments.push(
        Math.cos(a1) * radius * frac * w1,
        Math.sin(a1) * radius * frac * w1,
        0,
        Math.cos(a2) * radius * frac * w2,
        Math.sin(a2) * radius * frac * w2,
        0
      );
    }
  }

  return new Float32Array(segments);
}

function buildWebNodes(spokeCount: number, ringCount: number, radius: number) {
  const points: number[] = [0, 0, 0];

  for (let r = 1; r <= ringCount; r++) {
    const frac = r / ringCount;
    for (let s = 0; s < spokeCount; s++) {
      const angle = (s / spokeCount) * Math.PI * 2;
      const wobble = 1 + Math.sin(s * 1.7 + r) * 0.04;
      points.push(Math.cos(angle) * radius * frac * wobble, Math.sin(angle) * radius * frac * wobble, 0);
    }
  }

  return new Float32Array(points);
}

/** A soft circular sprite, generated on a canvas so glowing nodes don't need an image asset. */
function useGlowTexture() {
  return useMemo(() => {
    const size = 64;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      gradient.addColorStop(0, "rgba(255,255,255,1)");
      gradient.addColorStop(0.4, "rgba(255,255,255,0.7)");
      gradient.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, size, size);
    }
    return new THREE.CanvasTexture(canvas);
  }, []);
}

type WebLayerProps = {
  z: number;
  rotationSign: 1 | -1;
  scale: number;
  lineColor: string;
  lineOpacity: number;
  pointOpacity: number;
  pointSize: number;
  glowTexture: THREE.CanvasTexture;
};

/** One ring-and-spoke web, glowing at its intersections — stacked into a receding tunnel. */
function WebLayer({
  z,
  rotationSign,
  scale,
  lineColor,
  lineOpacity,
  pointOpacity,
  pointSize,
  glowTexture,
}: WebLayerProps) {
  const group = useRef<THREE.Group>(null);

  const { segments, nodes } = useMemo(
    () => ({ segments: buildWebSegments(16, 6, 9), nodes: buildWebNodes(16, 6, 9) }),
    []
  );

  const lineObject = useMemo(() => {
    const geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.BufferAttribute(segments, 3));
    const material = new THREE.LineBasicMaterial({
      color: lineColor,
      transparent: true,
      opacity: lineOpacity,
      fog: true,
    });
    return new THREE.LineSegments(geom, material);
  }, [segments, lineColor, lineOpacity]);

  const pointsGeometry = useMemo(() => {
    const geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.BufferAttribute(nodes, 3));
    return geom;
  }, [nodes]);

  useFrame((_, delta) => {
    if (!group.current) return;
    group.current.rotation.z += delta * 0.02 * rotationSign;
  });

  return (
    <group ref={group} position={[0, 0, z]} scale={scale}>
      <primitive object={lineObject} />
      <points geometry={pointsGeometry}>
        <pointsMaterial
          map={glowTexture}
          color="#4de3ff"
          size={pointSize}
          transparent
          opacity={pointOpacity}
          sizeAttenuation
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          fog
        />
      </points>
    </group>
  );
}

const layerConfigs: Omit<WebLayerProps, "glowTexture">[] = [
  { z: -2, rotationSign: 1, scale: 1, lineColor: "#e4123a", lineOpacity: 0.4, pointOpacity: 0.9, pointSize: 0.12 },
  { z: -10, rotationSign: -1, scale: 1.5, lineColor: "#1f6fff", lineOpacity: 0.3, pointOpacity: 0.75, pointSize: 0.16 },
  { z: -18, rotationSign: 1, scale: 2.1, lineColor: "#e4123a", lineOpacity: 0.22, pointOpacity: 0.6, pointSize: 0.2 },
  { z: -27, rotationSign: -1, scale: 2.8, lineColor: "#1f6fff", lineOpacity: 0.16, pointOpacity: 0.45, pointSize: 0.24 },
];

/** The whole web tunnel: mouse-driven parallax rotation, and a slow scroll-linked push into the depth. */
function WebTunnel({ isMobile }: { isMobile: boolean }) {
  const tunnel = useRef<THREE.Group>(null);
  const glowTexture = useGlowTexture();
  const layers = isMobile ? layerConfigs.slice(0, 2) : layerConfigs;

  useFrame((state) => {
    const g = tunnel.current;
    if (!g) return;
    const { x, y } = state.pointer;
    g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, y * 0.12, 0.03);
    g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, x * 0.16, 0.03);
    const scrollProgress = getScrollProgress();
    g.position.z = THREE.MathUtils.lerp(g.position.z, scrollProgress * 9, 0.05);
  });

  return (
    <group ref={tunnel}>
      {layers.map((cfg, i) => (
        <WebLayer key={i} {...cfg} glowTexture={glowTexture} />
      ))}
    </group>
  );
}

type FloaterConfig = {
  position: [number, number, number];
  color: string;
  geometry: "icosahedron" | "tetrahedron" | "octahedron";
  scale: number;
  speed: number;
};

const floaters: FloaterConfig[] = [
  { position: [-4.5, 1.4, -6], color: "#4de3ff", geometry: "icosahedron", scale: 0.6, speed: 0.22 },
  { position: [4.8, -1.2, -13], color: "#e4123a", geometry: "tetrahedron", scale: 0.75, speed: 0.16 },
  { position: [-3.6, -1.8, -20], color: "#1f6fff", geometry: "octahedron", scale: 0.55, speed: 0.28 },
];

function Floater({ position, color, geometry, scale, speed }: FloaterConfig) {
  const ref = useRef<THREE.Mesh>(null);
  const baseY = position[1];

  useFrame((state, delta) => {
    const m = ref.current;
    if (!m) return;
    m.rotation.x += delta * speed;
    m.rotation.y += delta * speed * 0.7;
    m.position.y = baseY + Math.sin(state.clock.elapsedTime * speed + position[0]) * 0.4;
  });

  return (
    <mesh ref={ref} position={position} scale={scale}>
      {geometry === "icosahedron" && <icosahedronGeometry args={[1, 0]} />}
      {geometry === "tetrahedron" && <tetrahedronGeometry args={[1, 0]} />}
      {geometry === "octahedron" && <octahedronGeometry args={[1, 0]} />}
      <meshBasicMaterial color={color} wireframe transparent opacity={0.7} fog />
    </mesh>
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
        camera={{ position: [0, 0, 6], fov: 55, near: 0.1, far: 60 }}
      >
        <color attach="background" args={[BG_COLOR]} />
        <fog attach="fog" args={[BG_COLOR, 8, isMobile ? 22 : 30]} />
        <Suspense fallback={null}>
          <WebTunnel isMobile={isMobile} />
          {!isMobile && floaters.map((f, i) => <Floater key={i} {...f} />)}
        </Suspense>
      </Canvas>
    </div>
  );
}
