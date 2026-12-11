/**
 * The city's downloaded assets (Poly Haven, CC0), as fetched and optimised
 * by scripts/fetch-city-assets.mjs into public/city/. Phones (the LOW tier)
 * get smaller files and no rooftop props; see CREDITS.md for sources.
 */
export type CityAsset = { key: string; file: string; kind: "model" | "texture" | "hdri"; set: "desktop" | "phone" | "both"; source: string };

const page = (id: string) => `https://polyhaven.com/a/${id}`;
const pair = (key: string, kind: CityAsset["kind"], id: string, file: (suffix: string) => string, phone = true): CityAsset[] => [
  { key, file: file(""), kind, set: "desktop", source: page(id) },
  ...(phone ? [{ key, file: file("-phone"), kind, set: "phone" as const, source: page(id) }] : []),
];

/** Rooftop and street props (desktop only) and the lab set (both). */
const MODELS: [key: string, id: string, phone: boolean][] = [
  ["aircon", "exterior_aircon_unit", false],
  ["airduct", "modular_airduct_rectangular_01", false],
  ["powerBox", "power_box_01", false],
  ["fireEscape", "modular_fire_escape", false],
  ["gutter", "modular_metal_gutter", false],
  ["streetLamp", "street_lamp_01", false],
  ["securityLight", "security_light", false],
  ["securityCamera", "security_camera_01", false],
  ["fence", "modular_chainlink_fence", false],
  ["microscope", "industrial_microscope", true],
  ["chemistry", "chemistry_set", true],
  ["desk", "metal_office_desk", true],
  ["fluorescent", "mounted_fluorescent_lights", true],
  ["cables", "modular_electric_cables", true],
];
/** Tiling surfaces; each has a colour, roughness and normal map. */
const TEXTURES = ["concrete_tile_facade", "concrete_wall_005", "brick_4", "bitumen", "asphalt_02", "corrugated_iron"];
const MAPS = ["diff", "rough", "nor"] as const;

export const CITY_ASSETS: CityAsset[] = [
  ...MODELS.flatMap(([key, id, phone]) => pair(key, "model", id, (s) => `models/${id}${s}.glb`, phone)),
  ...TEXTURES.flatMap((id) => MAPS.flatMap((m) => pair(`${id}.${m}`, "texture", id, (s) => `tex/${id}_${m}${s}.webp`))),
  ...pair("night", "hdri", "modern_buildings_night", (s) => `hdri/modern_buildings_night${s}.hdr`),
];

/** URL of an asset for this device class (phone = the LOW quality tier). Throws for a key the device has no file for. */
export function assetUrl(key: string, phone: boolean): string {
  const want = phone ? "phone" : "desktop";
  const a = CITY_ASSETS.find((x) => x.key === key && (x.set === want || x.set === "both"));
  if (!a) throw new Error(`No ${want} city asset "${key}"`);
  return `${import.meta.env.BASE_URL}city/${a.file}`;
}
