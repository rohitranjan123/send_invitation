import { ColorMode, Hierarchical, optimizeSync, PathSimplifyMode, vectorizeRaw } from "@neplex/vectorizer";
import sharp from "sharp";

/**
 * Raster to recolourable SVG, for flat illustrations (for example Gemini art
 * made with the flat prompt pack):
 *   1. remove a plain background by flood fill from the edges
 *   2. reduce to a few flat colours (k-means, or snap to a fixed palette)
 *   3. trace with vtracer (MIT) into smooth paths
 *   4. report each colour so it can be mapped to a theme role
 * Painterly art with gradients traces poorly; keep that as an image.
 */
export type VectorizeOptions = {
  /** Number of flat colours (2 to 16). Ignored when `palette` is given. */
  colors: number;
  /** Snap every pixel to these colours instead of finding them. */
  palette?: string[];
  /** Remove the plain background colour touching the edges. */
  removeBackground: boolean;
  /** Also clear background-coloured holes inside the art (gaps in a garland, inside a leaf outline). */
  clearHoles: boolean;
  /** Drop specks smaller than this many pixels (1 to 64). */
  speckle: number;
  /** Corner sharpness in degrees: low = rounder curves (0 to 180). */
  corners: number;
  /** Longest side the image is reduced to before tracing. */
  maxSize: number;
};

export const DEFAULT_OPTIONS: VectorizeOptions = { colors: 6, removeBackground: true, clearHoles: true, speckle: 12, corners: 60, maxSize: 1024 };

export type TracedColor = { hex: string; share: number };
export type VectorizeResult = { svg: string; width: number; height: number; colors: TracedColor[]; paths: number; bytes: number; background: string | null };

const hex = (r: number, g: number, b: number) => `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`.toUpperCase();
const parseHex = (h: string): [number, number, number] => {
  const n = parseInt(h.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const dist2 = (a: number, b: number, c: number, x: number, y: number, z: number) => (a - x) ** 2 + (b - y) ** 2 + (c - z) ** 2;

/** Background = the most common colour along the edges; flood fill everything like it that touches an edge. */
function removeBackground(px: Buffer, w: number, h: number, clearHoles: boolean, tolerance = 42): string | null {
  const counts = new Map<number, number>();
  const edge: number[] = [];
  for (let x = 0; x < w; x++) edge.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) edge.push(y * w, y * w + w - 1);
  for (const i of edge) {
    const o = i * 4;
    if (px[o + 3] < 128) continue;
    const key = ((px[o] >> 3) << 10) | ((px[o + 1] >> 3) << 5) | (px[o + 2] >> 3);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  if (!counts.size) return null;
  const [key, n] = [...counts].sort((a, b) => b[1] - a[1])[0];
  if (n < edge.length * 0.3) return null; // no single plain background
  const br = ((key >> 10) & 31) * 8 + 4;
  const bg = ((key >> 5) & 31) * 8 + 4;
  const bb = (key & 31) * 8 + 4;
  const tol2 = tolerance * tolerance;
  const seen = new Uint8Array(w * h);
  const stack: number[] = [];
  for (const i of edge) if (!seen[i]) {
    seen[i] = 1;
    stack.push(i);
  }
  while (stack.length) {
    const i = stack.pop()!;
    const o = i * 4;
    if (px[o + 3] >= 128 && dist2(px[o], px[o + 1], px[o + 2], br, bg, bb) > tol2) continue;
    px[o + 3] = 0;
    const x = i % w;
    const y = (i / w) | 0;
    const next = [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1];
    for (const j of next) if (j >= 0 && !seen[j]) {
      seen[j] = 1;
      stack.push(j);
    }
  }
  if (clearHoles) {
    // Enclosed areas of almost exactly the background colour are holes, not art.
    const hole2 = (tolerance * 0.55) ** 2;
    for (let o = 0; o < px.length; o += 4) if (px[o + 3] >= 128 && dist2(px[o], px[o + 1], px[o + 2], br, bg, bb) <= hole2) px[o + 3] = 0;
  }
  return hex(br, bg, bb);
}

/** Crop away empty transparent margins (keeping a 2% pad), so the SVG's box hugs the art. */
function trimToArt(px: Buffer, w: number, h: number) {
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (px[(y * w + x) * 4 + 3] >= 128) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  if (x1 < 0) return { px, w, h };
  const pad = Math.round(Math.max(w, h) * 0.02);
  x0 = Math.max(0, x0 - pad);
  y0 = Math.max(0, y0 - pad);
  x1 = Math.min(w - 1, x1 + pad);
  y1 = Math.min(h - 1, y1 + pad);
  const nw = x1 - x0 + 1;
  const nh = y1 - y0 + 1;
  const out = Buffer.alloc(nw * nh * 4);
  for (let y = 0; y < nh; y++) px.copy(out, y * nw * 4, ((y0 + y) * w + x0) * 4, ((y0 + y) * w + x1 + 1) * 4);
  return { px: out, w: nw, h: nh };
}

/** k-means on a sample of opaque pixels; returns k centres. */
function kmeans(px: Buffer, k: number): [number, number, number][] {
  const sample: [number, number, number][] = [];
  const total = px.length / 4;
  const step = Math.max(1, Math.floor(total / 40_000));
  for (let i = 0; i < total; i += step) if (px[i * 4 + 3] >= 128) sample.push([px[i * 4], px[i * 4 + 1], px[i * 4 + 2]]);
  if (!sample.length) return [];
  // k-means++ seeding
  const centres: [number, number, number][] = [sample[Math.floor(sample.length / 2)]];
  while (centres.length < k) {
    let best = sample[0];
    let bestD = -1;
    for (const s of sample) {
      const d = Math.min(...centres.map((c) => dist2(s[0], s[1], s[2], c[0], c[1], c[2])));
      if (d > bestD) {
        bestD = d;
        best = s;
      }
    }
    if (bestD <= 0) break;
    centres.push(best);
  }
  for (let iter = 0; iter < 12; iter++) {
    const sums = centres.map(() => [0, 0, 0, 0]);
    for (const s of sample) {
      let bi = 0;
      let bd = Infinity;
      centres.forEach((c, i) => {
        const d = dist2(s[0], s[1], s[2], c[0], c[1], c[2]);
        if (d < bd) {
          bd = d;
          bi = i;
        }
      });
      sums[bi][0] += s[0];
      sums[bi][1] += s[1];
      sums[bi][2] += s[2];
      sums[bi][3]++;
    }
    centres.forEach((c, i) => {
      if (sums[i][3]) {
        c[0] = Math.round(sums[i][0] / sums[i][3]);
        c[1] = Math.round(sums[i][1] / sums[i][3]);
        c[2] = Math.round(sums[i][2] / sums[i][3]);
      }
    });
  }
  return centres;
}

export async function vectorizeImage(input: Buffer, opts: VectorizeOptions): Promise<VectorizeResult> {
  const { data, info } = await sharp(input, { failOn: "none" })
    .rotate()
    .resize({ width: opts.maxSize, height: opts.maxSize, fit: "inside", withoutEnlargement: true })
    .median(3) // flatten AI noise so areas trace as one shape
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let px: Buffer = Buffer.from(data);
  let { width: w, height: h } = info;
  const background = opts.removeBackground ? removeBackground(px, w, h, opts.clearHoles) : null;
  if (background) ({ px, w, h } = trimToArt(px, w, h));

  const centres = opts.palette?.length ? opts.palette.map(parseHex) : kmeans(px, Math.min(16, Math.max(2, opts.colors)));
  const counts = new Array(centres.length).fill(0);
  let opaque = 0;
  for (let o = 0; o < px.length; o += 4) {
    if (px[o + 3] < 128) {
      px[o] = px[o + 1] = px[o + 2] = px[o + 3] = 0;
      continue;
    }
    let bi = 0;
    let bd = Infinity;
    for (let i = 0; i < centres.length; i++) {
      const d = dist2(px[o], px[o + 1], px[o + 2], centres[i][0], centres[i][1], centres[i][2]);
      if (d < bd) {
        bd = d;
        bi = i;
      }
    }
    [px[o], px[o + 1], px[o + 2]] = centres[bi];
    px[o + 3] = 255;
    counts[bi]++;
    opaque++;
  }

  const raw = await vectorizeRaw(
    px,
    { width: w, height: h },
    {
      colorMode: ColorMode.Color,
      hierarchical: Hierarchical.Stacked,
      filterSpeckle: Math.max(1, Math.round(Math.sqrt(opts.speckle))),
      colorPrecision: 8,
      layerDifference: 1,
      mode: PathSimplifyMode.Spline,
      cornerThreshold: opts.corners,
      lengthThreshold: 4,
      maxIterations: 10,
      spliceThreshold: 45,
      pathPrecision: 2,
    },
  );
  let svg = snapFills(tidy(raw, w, h), centres);
  try {
    svg = snapFills(tidy(optimizeSync(svg), w, h), centres); // shorter paths, same look
  } catch {
    // keep the unoptimised SVG
  }
  const colors = centres
    .map((c, i) => ({ hex: hex(...c), share: opaque ? counts[i] / opaque : 0 }))
    .filter((c) => c.share > 0.001)
    .sort((a, b) => b.share - a.share);
  return { svg, width: w, height: h, colors, paths: (svg.match(/<path/g) ?? []).length, bytes: Buffer.byteLength(svg), background };
}

/** The tracer averages colours slightly; put every fill back on one of our flat colours so roles map exactly. */
function snapFills(svg: string, centres: [number, number, number][]) {
  if (!centres.length) return svg;
  return svg.replace(/fill="#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})"/g, (_, c: string) => {
    const full = c.length === 3 ? c.split("").map((x) => x + x).join("") : c;
    const [r, g, b] = parseHex(full);
    let best = centres[0];
    let bd = Infinity;
    for (const k of centres) {
      const d = dist2(r, g, b, k[0], k[1], k[2]);
      if (d < bd) {
        bd = d;
        best = k;
      }
    }
    return `fill="${hex(...best)}"`;
  });
}

/** viewBox instead of fixed size, uppercase fills, no transparent filler paths. */
function tidy(svg: string, w: number, h: number) {
  return svg
    .replace(/<\?xml[^>]*>\s*/, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<svg[^>]*>/, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">`)
    .replace(/fill="(#[0-9a-fA-F]{6})"/g, (_, c: string) => `fill="${c.toUpperCase()}"`)
    .replace(/<path[^>]*fill="#000000"[^>]*fill-opacity="0"[^>]*\/>/g, "")
    .replace(/\s{2,}/g, " ");
}

export { applyRoles, guessRole, PROMPT_PALETTE, ROLES, type Role } from "./roles";
