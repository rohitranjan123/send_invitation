/**
 * Builds the procedural prop library.
 *
 *   npm run props:build              rebuild everything
 *   node scripts/props/build.mjs --if-missing   (runs before `npm run dev`)
 *
 * Output (deterministic, so ids are stable across rebuilds):
 *   public/props/svg/<category>/<id>.svg
 *   public/props/manifest.json   one entry per prop, with tags for search
 * Review decisions live separately in data/props-review.json.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { arches, borders, dividers, frames, textFrames } from "./gen-frames.mjs";
import { hangings, icons, torans } from "./gen-hanging.mjs";
import { corners, mandalas, paisleys, rangolis } from "./gen-ornaments.mjs";

const ROOT = path.resolve(import.meta.dirname, "../..");
const OUT = path.join(ROOT, "public/props");
const MANIFEST = path.join(OUT, "manifest.json");

if (process.argv.includes("--if-missing") && existsSync(MANIFEST)) process.exit(0);

const started = Date.now();
const batches = [
  ["mandala", () => mandalas(900)],
  ["rangoli", () => rangolis(500)],
  ["corner", () => corners(450)],
  ["frame", () => frames(450)],
  ["border", () => borders(350)],
  ["divider", () => dividers(400)],
  ["arch", () => arches(250)],
  ["toran", () => torans(200)],
  ["hanging", () => hangings(120)],
  ["paisley", () => paisleys(180)],
  ["text-frame", () => textFrames(90)],
  ["icon", () => icons()],
];

rmSync(path.join(OUT, "svg"), { recursive: true, force: true });
const manifest = [];
const seen = new Set();
const ROLES = ["metal", "primary", "accent", "soft"];

for (const [name, make] of batches) {
  const dir = path.join(OUT, "svg", name);
  mkdirSync(dir, { recursive: true });
  let kept = 0;
  for (const p of make()) {
    const hash = createHash("sha1").update(p.svg).digest("hex");
    if (seen.has(hash)) continue; // identical drawing from a different seed
    seen.add(hash);
    const id = `${p.category}-${hash.slice(0, 10)}`;
    const file = `props/svg/${name}/${id}.svg`;
    writeFileSync(path.join(ROOT, "public", file), p.svg);
    const vb = /viewBox="([^"]+)"/.exec(p.svg)[1].split(" ").map(Number);
    manifest.push({
      id,
      category: p.category,
      subcategory: p.subcategory,
      file,
      width: vb[2],
      height: vb[3],
      bytes: Buffer.byteLength(p.svg),
      tags: [...new Set(p.tags)],
      events: p.events,
      density: p.density,
      orientation: p.orientation,
      layerRole: p.layerRole,
      anchor: p.anchor,
      colorRoles: ROLES.filter((r) => p.svg.includes(`--${r},`)),
      recolourable: true,
      animatable: p.svg.includes('class="s"'),
      source: { type: "procedural", generator: `scripts/props/${name}`, params: p.params },
      licence: "Owned: generated in-house by code in this repository",
    });
    kept++;
  }
  console.log(`${name.padEnd(11)} ${kept}`);
}

writeFileSync(MANIFEST, JSON.stringify(manifest));
const mb = manifest.reduce((s, p) => s + p.bytes, 0) / 1e6;
console.log(`\n${manifest.length} props, ${mb.toFixed(1)} MB, in ${((Date.now() - started) / 1000).toFixed(1)}s`);
