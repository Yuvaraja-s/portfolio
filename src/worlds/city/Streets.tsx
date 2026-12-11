import { useEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import { assetUrl } from "./assets";
import { AVENUES, CITY } from "./skyline";

const SIZE = CITY.radius * 2 + 400;
/** Asphalt texture repeat, metres per tile. */
const TILE = 8;

/**
 * Wet asphalt under the whole city: the asphalt maps tiled every 8 m,
 * puddles (a world-space noise mask) drop the roughness to 0.25 so they
 * mirror the night sky from the HDRI, and kerbs line every avenue.
 */
export default function Streets({ phone }: { phone: boolean }) {
  const gl = useThree((s) => s.gl);

  const built = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({ color: "#7d8088", roughness: 1, metalness: 0, envMapIntensity: 0.9 });
    mat.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec2 vStreetXZ;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvStreetXZ = (modelMatrix * vec4(transformed, 1.0)).xz;");
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
          varying vec2 vStreetXZ;
          float sHash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
          float sNoise(vec2 p) {
            vec2 i = floor(p), f = fract(p);
            vec2 u = f * f * (3.0 - 2.0 * f);
            return mix(mix(sHash(i), sHash(i + vec2(1, 0)), u.x), mix(sHash(i + vec2(0, 1)), sHash(i + vec2(1, 1)), u.x), u.y);
          }
          float puddle() {
            float n = sNoise(vStreetXZ / 9.0) * 0.65 + sNoise(vStreetXZ / 3.1) * 0.35;
            return smoothstep(0.56, 0.64, n);
          }`,
        )
        .replace("#include <map_fragment>", "#include <map_fragment>\ndiffuseColor.rgb *= mix(1.0, 0.55, puddle());")
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.25, puddle());");
    };
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(SIZE, SIZE), mat);
    ground.rotation.x = -Math.PI / 2;

    // Kerbs on both edges of every avenue.
    const kerbGeo = new THREE.BoxGeometry(1, 1, 1);
    const kerbs = new THREE.InstancedMesh(kerbGeo, new THREE.MeshStandardMaterial({ color: "#3a3d45", roughness: 0.8 }), AVENUES.length * 2);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
    const len = CITY.radius * 2;
    let k = 0;
    for (const a of AVENUES)
      for (const side of [-1, 1]) {
        const off = side * (CITY.street / 2);
        if (a.x !== undefined) kerbs.setMatrixAt(k++, m4.compose(new THREE.Vector3(a.x + off, 0.09, 0), q, new THREE.Vector3(0.3, 0.18, len)));
        else kerbs.setMatrixAt(k++, m4.compose(new THREE.Vector3(0, 0.09, a.z! + off), q, new THREE.Vector3(len, 0.18, 0.3)));
      }
    kerbs.frustumCulled = false;
    return { ground, mat, kerbs, kerbGeo };
  }, []);

  // Asphalt maps and the HDRI load after first paint.
  useEffect(() => {
    let alive = true;
    const owned: THREE.Texture[] = [];
    const tex = new THREE.TextureLoader();
    const maps: [string, "map" | "roughnessMap" | "normalMap"][] = [
      ["asphalt_02.diff", "map"],
      ["asphalt_02.rough", "roughnessMap"],
      ["asphalt_02.nor", "normalMap"],
    ];
    for (const [key, slot] of maps)
      tex.load(assetUrl(key, phone), (t) => {
        if (!alive) return t.dispose();
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(SIZE / TILE, SIZE / TILE);
        t.anisotropy = 8;
        if (slot === "map") t.colorSpace = THREE.SRGBColorSpace;
        owned.push(t);
        built.mat[slot] = t;
        built.mat.needsUpdate = true;
      });
    const pmrem = new THREE.PMREMGenerator(gl);
    new RGBELoader().load(assetUrl("night", phone), (hdr) => {
      if (!alive) return hdr.dispose();
      hdr.mapping = THREE.EquirectangularReflectionMapping;
      const env = pmrem.fromEquirectangular(hdr).texture;
      hdr.dispose();
      owned.push(env);
      built.mat.envMap = env;
      built.mat.needsUpdate = true;
    });
    return () => {
      alive = false;
      pmrem.dispose();
      owned.forEach((t) => t.dispose());
    };
  }, [built, gl, phone]);

  useEffect(
    () => () => {
      built.ground.geometry.dispose();
      built.mat.dispose();
      built.kerbGeo.dispose();
      (built.kerbs.material as THREE.Material).dispose();
      built.kerbs.dispose();
    },
    [built],
  );

  return (
    <group>
      <primitive object={built.ground} />
      <primitive object={built.kerbs} />
    </group>
  );
}
