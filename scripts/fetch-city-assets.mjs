#!/usr/bin/env node
/**
 * Fetch the city's Poly Haven (CC0) assets and optimise them into public/city/.
 *
 *   node scripts/fetch-city-assets.mjs --scratch /some/dir/outside/the/repo [--only id,id]
 *
 * Downloads land in the scratch folder (never the repo). Models are glTF at
 * 1k; the material-variant extension is stripped so only the default look's
 * textures are fetched; then the glTF-Transform CLI (run through npx, not a
 * dependency) welds, simplifies, meshopt-compresses and re-encodes textures
 * as WebP. Textures are resized with ImageMagick; the HDRI is resampled
 * here, keeping its full light range.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync, readFileSync, existsSync, statSync } from "node:fs";
import { dirname, join, normalize, resolve, isAbsolute } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "public", "city");
const API = "https://api.polyhaven.com/files/";
const UA = { "User-Agent": "portfolio-asset-fetch" };

/**
 * Optimisation profiles (budget-driven: ≤ 4.5 MB desktop, ≤ 2.0 MB phone in all).
 * Geometry is most of each file, so the simplifier does the heavy lifting.
 */
const NEAR = { tex: 256, ratio: 0.5, error: 0.01 }; // on the hero's roof, close to the camera
const FAR = { tex: 256, ratio: 0.3, error: 0.02 };
const PHONE = { tex: 128, ratio: 0.2, error: 0.02 };

/**
 * Models: the rooftop/street set (desktop only: phones run the LOW tier, which
 * has props off) and the chapter 3 lab set (desktop and phone).
 */
export const MODELS = [
  { id: "exterior_aircon_unit", key: "aircon", desktop: NEAR },
  { id: "modular_airduct_rectangular_01", key: "airduct", desktop: NEAR },
  { id: "power_box_01", key: "powerBox", desktop: NEAR },
  { id: "modular_fire_escape", key: "fireEscape", desktop: FAR },
  { id: "modular_metal_gutter", key: "gutter", desktop: FAR },
  { id: "street_lamp_01", key: "streetLamp", desktop: FAR },
  { id: "security_light", key: "securityLight", desktop: FAR },
  { id: "security_camera_01", key: "securityCamera", desktop: FAR },
  { id: "modular_chainlink_fence", key: "fence", desktop: FAR },
  { id: "industrial_microscope", key: "microscope", desktop: FAR, phone: PHONE },
  { id: "chemistry_set", key: "chemistry", desktop: FAR, phone: PHONE },
  { id: "metal_office_desk", key: "desk", desktop: FAR, phone: PHONE },
  { id: "mounted_fluorescent_lights", key: "fluorescent", desktop: FAR, phone: PHONE },
  { id: "modular_electric_cables", key: "cables", desktop: FAR, phone: PHONE },
];
/** Planned but left out for the budget: the façade kit (~1 MB even simplified; towers are instanced boxes) and the flood lights (~400 kB; the security light covers them). */
export const DROPPED = ["modular_urban_apartments_facade", "flood_lights"];
/** Tiling surfaces: towers, roofs, streets, tanks. */
export const TEXTURES = ["concrete_tile_facade", "concrete_wall_005", "brick_4", "bitumen", "asphalt_02", "corrugated_iron"];
const TEXTURE_MAPS = { diff: "Diffuse", rough: "Rough", nor: "nor_gl" };
export const HDRI = "modern_buildings_night";

/** Tiling textures and the HDRI per set (the HDRI only lights reflections, so 512 wide is plenty). */
const SETS = {
  desktop: { tex: 512, hdri: 512 },
  phone: { tex: 256, hdri: 256 },
};

const args = process.argv.slice(2);
const opt = (name) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const scratch = opt("scratch");
const only = opt("only")?.split(",");
const want = (id) => !only || only.includes(id);
const main = import.meta.url === pathToFileURL(process.argv[1] ?? "").href;

async function json(url) {
  const r = await fetch(url, { headers: UA });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.json();
}

async function download(url, file) {
  if (!url.startsWith("https://dl.polyhaven.org/")) throw new Error(`unexpected host: ${url}`);
  if (existsSync(file)) return;
  const r = await fetch(url, { headers: UA });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, Buffer.from(await r.arrayBuffer()));
}

/** A relative path from a listing, kept inside `base`. */
function inside(base, rel) {
  const p = normalize(join(base, rel));
  if (isAbsolute(rel) || rel.includes("..") || !p.startsWith(base)) throw new Error(`unsafe path: ${rel}`);
  return p;
}

const run = (cmd, argv) => execFileSync(cmd, argv, { stdio: ["ignore", "ignore", "inherit"] });
const gltf = (...argv) => run("npx", ["--yes", "@gltf-transform/cli@4", ...argv]);

/** Drop KHR_materials_variants so only the default materials' images are kept. */
function stripVariants(doc) {
  delete doc.extensions?.KHR_materials_variants;
  doc.extensionsUsed = (doc.extensionsUsed ?? []).filter((e) => e !== "KHR_materials_variants");
  for (const m of doc.meshes ?? []) for (const p of m.primitives ?? []) delete p.extensions?.KHR_materials_variants;
  const used = new Set();
  for (const m of doc.meshes ?? []) for (const p of m.primitives ?? []) if (p.material !== undefined) used.add(p.material);
  const tex = new Set();
  const walk = (o) => {
    if (!o || typeof o !== "object") return;
    if (typeof o.index === "number") tex.add(o.index);
    for (const v of Object.values(o)) walk(v);
  };
  for (const i of used) walk(doc.materials?.[i]);
  return new Set([...tex].map((t) => doc.textures?.[t]?.source).filter((s) => s !== undefined).map((s) => doc.images[s].uri));
}

async function model({ id, ...sets }) {
  const files = await json(API + id);
  const entry = files.gltf?.["1k"]?.gltf;
  if (!entry) throw new Error(`${id}: no 1k glTF`);
  const dir = join(scratch, "models", id);
  const src = join(dir, `${id}.gltf`);
  await download(entry.url, src);
  const doc = JSON.parse(readFileSync(src, "utf8"));
  const images = stripVariants(doc);
  const clean = join(dir, `${id}.default.gltf`);
  writeFileSync(clean, JSON.stringify(doc));
  for (const [rel, f] of Object.entries(entry.include ?? {})) {
    if (rel.endsWith(".bin") || images.has(rel)) await download(f.url, inside(dir, rel));
  }
  mkdirSync(join(OUT, "models"), { recursive: true });
  for (const set of ["desktop", "phone"]) {
    const p = sets[set];
    if (!p) continue;
    const out = join(OUT, "models", set === "desktop" ? `${id}.glb` : `${id}-phone.glb`);
    gltf("optimize", clean, out, "--compress", "meshopt", "--texture-compress", "webp", "--texture-size", String(p.tex), "--simplify-ratio", String(p.ratio), "--simplify-error", String(p.error));
    console.log(`${set.padEnd(7)} ${id}: ${(statSync(out).size / 1024).toFixed(0)} kB`);
  }
}

async function texture(id) {
  const files = await json(API + id);
  mkdirSync(join(OUT, "tex"), { recursive: true });
  for (const [short, key] of Object.entries(TEXTURE_MAPS)) {
    const url = files[key]?.["1k"]?.jpg?.url;
    if (!url) throw new Error(`${id}: no 1k ${key}`);
    const src = join(scratch, "tex", id, `${short}.jpg`);
    await download(url, src);
    for (const [set, s] of Object.entries(SETS)) {
      const out = join(OUT, "tex", `${id}_${short}${set === "phone" ? "-phone" : ""}.webp`);
      run("convert", [src, "-resize", `${s.tex}x${s.tex}`, "-quality", short === "nor" ? "85" : "72", out]);
      console.log(`${set.padEnd(7)} ${id}_${short}: ${(statSync(out).size / 1024).toFixed(0)} kB`);
    }
  }
}

/** Radiance .hdr (RGBE, flat or new-style RLE scanlines) → linear floats. */
export function readRGBE(buf) {
  let pos = 0;
  const line = () => {
    const end = buf.indexOf(10, pos);
    const s = buf.toString("latin1", pos, end);
    pos = end + 1;
    return s;
  };
  if (!line().startsWith("#?")) throw new Error("not a Radiance file");
  for (let l = line(); l !== ""; l = line()) if (l.startsWith("FORMAT=") && l !== "FORMAT=32-bit_rle_rgbe") throw new Error(l);
  const m = /^-Y (\d+) \+X (\d+)$/.exec(line());
  if (!m) throw new Error("unsupported orientation");
  const h = +m[1], w = +m[2];
  const rgbe = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const row = rgbe.subarray(y * w * 4, (y + 1) * w * 4);
    if (w >= 8 && w < 32768 && buf[pos] === 2 && buf[pos + 1] === 2 && !(buf[pos + 2] & 0x80)) {
      pos += 4;
      for (let c = 0; c < 4; c++) {
        for (let x = 0; x < w; ) {
          let n = buf[pos++];
          if (n > 128) {
            n -= 128;
            const v = buf[pos++];
            for (let i = 0; i < n; i++) row[(x++) * 4 + c] = v;
          } else for (let i = 0; i < n; i++) row[(x++) * 4 + c] = buf[pos++];
        }
      }
    } else {
      row.set(buf.subarray(pos, pos + w * 4));
      pos += w * 4;
    }
  }
  const data = new Float32Array(w * h * 3);
  for (let i = 0; i < w * h; i++) {
    const e = rgbe[i * 4 + 3];
    const f = e ? Math.pow(2, e - 136) : 0;
    data[i * 3] = rgbe[i * 4] * f;
    data[i * 3 + 1] = rgbe[i * 4 + 1] * f;
    data[i * 3 + 2] = rgbe[i * 4 + 2] * f;
  }
  return { w, h, data };
}

/** Halve both sides by averaging 2×2 blocks (light is linear, so the mean keeps the energy). */
export function halve({ w, h, data }) {
  const W = w >> 1, H = h >> 1, out = new Float32Array(W * H * 3);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      for (let c = 0; c < 3; c++) {
        const at = (yy, xx) => data[(yy * w + xx) * 3 + c];
        out[(y * W + x) * 3 + c] = (at(2 * y, 2 * x) + at(2 * y, 2 * x + 1) + at(2 * y + 1, 2 * x) + at(2 * y + 1, 2 * x + 1)) / 4;
      }
  return { w: W, h: H, data: out };
}

/** Linear floats → a flat (uncompressed) Radiance file, which three's RGBELoader reads. */
export function writeRGBE({ w, h, data }) {
  const head = Buffer.from(`#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y ${h} +X ${w}\n`, "latin1");
  const px = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const r = data[i * 3], g = data[i * 3 + 1], b = data[i * 3 + 2];
    const v = Math.max(r, g, b);
    if (v < 1e-32) continue;
    const e = Math.ceil(Math.log2(v) + 1e-9);
    const scale = 256 / Math.pow(2, e);
    px[i * 4] = Math.min(255, Math.floor(r * scale));
    px[i * 4 + 1] = Math.min(255, Math.floor(g * scale));
    px[i * 4 + 2] = Math.min(255, Math.floor(b * scale));
    px[i * 4 + 3] = e + 128;
  }
  // A flat file must not open like an RLE scanline (2, 2, <128).
  if (px[0] === 2 && px[1] === 2 && px[2] < 128) px[0] = 3;
  return Buffer.concat([head, px]);
}

async function hdri(id) {
  const files = await json(API + id);
  const url = files.hdri?.["1k"]?.hdr?.url;
  if (!url) throw new Error(`${id}: no 1k hdr`);
  const src = join(scratch, "hdri", `${id}_1k.hdr`);
  await download(url, src);
  mkdirSync(join(OUT, "hdri"), { recursive: true });
  // ImageMagick builds without HDRI support clip light to 0–1, so resample here.
  let img = readRGBE(readFileSync(src));
  for (const [set, s] of Object.entries(SETS).sort((a, b) => b[1].hdri - a[1].hdri)) {
    while (img.w > s.hdri) img = halve(img);
    const out = join(OUT, "hdri", `${id}${set === "phone" ? "-phone" : ""}.hdr`);
    writeFileSync(out, writeRGBE(img));
    console.log(`${set.padEnd(7)} ${id}: ${(statSync(out).size / 1024).toFixed(0)} kB`);
  }
}

/** CREDITS.md: every kept asset with its Poly Haven name and page. */
async function credits() {
  const ids = [...MODELS.map((m) => m.id), ...TEXTURES, HDRI];
  const rows = [];
  for (const id of ids) {
    const info = await json(`https://api.polyhaven.com/info/${id}`);
    rows.push(`| \`${id}\` | ${String(info.name ?? id).replace(/\|/g, "/")} | CC0, Poly Haven | https://polyhaven.com/a/${id} |`);
  }
  const md = [
    "# City assets — credits",
    "",
    "Every model, texture and HDRI in this folder comes from [Poly Haven](https://polyhaven.com) under CC0 (public domain).",
    "They were optimised for the web by `scripts/fetch-city-assets.mjs` (simplified, meshopt-compressed, WebP textures, resampled HDRI).",
    "",
    "| Poly Haven id | Name | Licence | Source |",
    "|---|---|---|---|",
    ...rows,
    "",
  ].join("\n");
  writeFileSync(join(OUT, "CREDITS.md"), md);
}

if (main) {
  if (!scratch || !isAbsolute(scratch) || resolve(scratch).startsWith(ROOT)) {
    console.error("Give --scratch <absolute dir outside the repo>.");
    process.exit(1);
  }
  for (const m of MODELS) if (want(m.id)) await model(m);
  for (const id of TEXTURES) if (want(id)) await texture(id);
  if (want(HDRI)) await hdri(HDRI);
  await credits();
}
