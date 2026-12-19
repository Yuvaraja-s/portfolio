import { useMemo, useRef } from "react";
import IslandCanvas from "../IslandCanvas";
import { GlobeScene } from "../globe/ParticleGlobe";
import { PassScene, type PassControl } from "./LanyardPass";
import type { Vec3 } from "./strap";

/**
 * Contact's 3D piece: the particle globe turning behind, the pass hanging in
 * front on its strap. One canvas for both, so Contact holds one WebGL context.
 */
export default function ContactStage() {
  const control = useRef<PassControl | null>(null);
  const phone = typeof window !== "undefined" && window.innerWidth < 768;
  const anchor = useMemo<Vec3>(() => [0, 2.35, 0], []);
  return (
    <IslandCanvas
      className="contact-stage"
      camera={{ position: [0, 0, 5.2], fov: 38 }}
      label="Contact pass — press Enter to turn it over"
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          control.current?.flip();
        }
      }}
    >
      <GlobeScene radius={phone ? 1.35 : 1.6} position={[0, -0.1, -2.6]} />
      <PassScene anchor={anchor} control={control} phone={phone} />
    </IslandCanvas>
  );
}
