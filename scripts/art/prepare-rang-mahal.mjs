/**
 * Prepare the Rang Mahal template's painted art from art-inbox/wedding:
 * backgrounds sized for 1080x1920, couples cut out from their plain
 * background, and soft shade overlays so text stays readable.
 *
 *   node scripts/art/prepare-rang-mahal.mjs
 *
 * The flat pieces (f1-f6) go through /admin/vectorize instead, so they
 * become recolourable SVG props.
 */
import { mkdirSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

const IN = "art-inbox/wedding";
const OUT = "public/art/rang-mahal";
mkdirSync(OUT, { recursive: true });

async function background(file, name) {
  await sharp(path.join(IN, file)).resize(1080, 1920, { fit: "cover", position: "centre" }).webp({ quality: 82 }).toFile(path.join(OUT, `${name}.webp`));
}

/** Flood-fill the plain background from the edges, feather the edge, trim. */
async function cutout(file, name, width) {
  const { data, info } = await sharp(path.join(IN, file)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const px = Buffer.from(data);
  // Background colour: the average of the four corners' 20x20 patches.
  let r = 0, g = 0, b = 0, n = 0;
  for (const [cx, cy] of [[0, 0], [w - 20, 0], [0, h - 20], [w - 20, h - 20]])
    for (let y = cy; y < cy + 20; y++)
      for (let x = cx; x < cx + 20; x++) {
        const o = (y * w + x) * 4;
        r += px[o]; g += px[o + 1]; b += px[o + 2]; n++;
      }
  r /= n; g /= n; b /= n;
  const d = (o) => Math.sqrt((px[o] - r) ** 2 + (px[o + 1] - g) ** 2 + (px[o + 2] - b) ** 2);
  const T = 26; // inside this distance it's background
  const mask = new Uint8Array(w * h);
  const stack = [];
  for (let x = 0; x < w; x++) stack.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) stack.push(y * w, y * w + w - 1);
  while (stack.length) {
    const i = stack.pop();
    if (mask[i] || d(i * 4) > T) continue;
    mask[i] = 1;
    const x = i % w, y = (i / w) | 0;
    if (x > 0) stack.push(i - 1);
    if (x < w - 1) stack.push(i + 1);
    if (y > 0) stack.push(i - w);
    if (y < h - 1) stack.push(i + w);
  }
  for (let i = 0; i < w * h; i++) if (mask[i]) px[i * 4 + 3] = 0;
  // Feather: blur only the alpha channel a little, keep colour as is.
  const alpha = await sharp(px, { raw: { width: w, height: h, channels: 4 } }).extractChannel(3).blur(1.2).raw().toBuffer();
  for (let i = 0; i < w * h; i++) px[i * 4 + 3] = Math.min(px[i * 4 + 3], alpha[i]);
  await sharp(px, { raw: { width: w, height: h, channels: 4 } })
    .trim({ threshold: 1 })
    .resize({ width, withoutEnlargement: true })
    .webp({ quality: 88, alphaQuality: 90 })
    .toFile(path.join(OUT, `${name}.webp`));
}

/** Gradient overlays (black, fading), drawn as SVG and saved as PNG. */
async function shade(name, stops, w = 1080, h = 1920) {
  const s = stops.map(([o, a]) => `<stop offset="${o}" stop-color="#14040a" stop-opacity="${a}"/>`).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">${s}</linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`;
  await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(path.join(OUT, `${name}.png`));
}

await background("p3-mandap.png", "mandap");
await background("p4-courtyard.png", "courtyard");
await cutout("p1-anchor.png", "couple-wedding", 960);
await cutout("p2-haldi.png", "couple-haldi", 960);
await shade("shade-top", [[0, 0.85], [0.42, 0.55], [0.62, 0]]);
await shade("shade-bottom", [[0.55, 0], [0.8, 0.6], [1, 0.9]]);
await shade("shade-even", [[0, 0.62], [0.5, 0.5], [1, 0.7]]);
console.log("done");
