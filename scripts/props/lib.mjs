/**
 * Shared helpers for the procedural prop generators.
 *
 * Every prop is an SVG whose colours are CSS variables with fallbacks:
 *   --metal    lines and gilding      (default gold)
 *   --primary  main fill              (default maroon)
 *   --accent   second fill            (default rose)
 *   --soft     pale wash              (default cream)
 * so a theme can recolour any prop at render time. Stroked shapes carry
 * class "s" and pathLength="1" (for draw-on animation), fills carry class "f".
 */
import { createHash } from "node:crypto";

export const C = {
  metal: "var(--metal,#D4AF37)",
  primary: "var(--primary,#8E1B2A)",
  accent: "var(--accent,#E8577A)",
  soft: "var(--soft,#F6E7C8)",
};

/** Deterministic RNG from a string seed. */
export function rng(seed) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    range: (min, max) => min + next() * (max - min),
    int: (min, max) => Math.floor(min + next() * (max - min + 1)),
    chance: (p) => next() < p,
  };
}

export const shortHash = (obj) => createHash("sha1").update(JSON.stringify(obj)).digest("hex").slice(0, 10);

/** Round numbers so files stay small. */
export const n = (v) => Math.round(v * 100) / 100;

/* ------------------------------ shapes ------------------------------ */

/** Petal shapes: base at origin, pointing along +y, length L, half-width W. */
export const PETALS = {
  almond: (L, W) => `M0 0C${n(W)} ${n(L * 0.3)} ${n(W)} ${n(L * 0.7)} 0 ${n(L)}C${n(-W)} ${n(L * 0.7)} ${n(-W)} ${n(L * 0.3)} 0 0Z`,
  teardrop: (L, W) => `M0 0C${n(W * 0.4)} ${n(L * 0.2)} ${n(W * 1.3)} ${n(L * 0.6)} 0 ${n(L)}C${n(-W * 1.3)} ${n(L * 0.6)} ${n(-W * 0.4)} ${n(L * 0.2)} 0 0Z`,
  lancet: (L, W) => `M0 0Q${n(W * 1.4)} ${n(L * 0.5)} 0 ${n(L)}Q${n(-W * 1.4)} ${n(L * 0.5)} 0 0Z`,
  lotus: (L, W) => `M0 0C${n(W * 1.3)} ${n(L * 0.3)} ${n(W * 0.7)} ${n(L * 0.8)} 0 ${n(L)}C${n(-W * 0.7)} ${n(L * 0.8)} ${n(-W * 1.3)} ${n(L * 0.3)} 0 0Z`,
  round: (L, W) => `M0 0C${n(W * 1.35)} 0 ${n(W * 1.35)} ${n(L)} 0 ${n(L)}C${n(-W * 1.35)} ${n(L)} ${n(-W * 1.35)} 0 0 0Z`,
  heart: (L, W) =>
    `M0 0C${n(W)} ${n(L * 0.3)} ${n(W * 1.2)} ${n(L)} ${n(W * 0.35)} ${n(L)}C${n(W * 0.1)} ${n(L)} 0 ${n(L * 0.92)} 0 ${n(L * 0.84)}C0 ${n(L * 0.92)} ${n(-W * 0.1)} ${n(L)} ${n(-W * 0.35)} ${n(L)}C${n(-W * 1.2)} ${n(L)} ${n(-W)} ${n(L * 0.3)} 0 0Z`,
  spade: (L, W) => `M0 0C${n(W * 1.5)} ${n(L * 0.45)} ${n(W * 0.2)} ${n(L * 0.7)} 0 ${n(L)}C${n(-W * 0.2)} ${n(L * 0.7)} ${n(-W * 1.5)} ${n(L * 0.45)} 0 0Z`,
};
export const PETAL_KEYS = Object.keys(PETALS);

export function stroke(color, width, extra = "") {
  return `class="s" fill="none" stroke="${color}" stroke-width="${n(width)}" stroke-linecap="round" stroke-linejoin="round" pathLength="1"${extra ? " " + extra : ""}`;
}
export function fill(color, opacity = 1) {
  return `class="f" fill="${color}"${opacity < 1 ? ` fill-opacity="${n(opacity)}"` : ""}`;
}

/** Cubic bezier point + tangent angle in degrees. */
export function bezier(p0, p1, p2, p3, t) {
  const mt = 1 - t;
  const x = mt ** 3 * p0[0] + 3 * mt ** 2 * t * p1[0] + 3 * mt * t ** 2 * p2[0] + t ** 3 * p3[0];
  const y = mt ** 3 * p0[1] + 3 * mt ** 2 * t * p1[1] + 3 * mt * t ** 2 * p2[1] + t ** 3 * p3[1];
  const dx = 3 * mt ** 2 * (p1[0] - p0[0]) + 6 * mt * t * (p2[0] - p1[0]) + 3 * t ** 2 * (p3[0] - p2[0]);
  const dy = 3 * mt ** 2 * (p1[1] - p0[1]) + 6 * mt * t * (p2[1] - p1[1]) + 3 * t ** 2 * (p3[1] - p2[1]);
  return { x, y, angle: (Math.atan2(dy, dx) * 180) / Math.PI };
}

/** Wrap inner markup as a standalone, recolourable SVG. */
export function svgDoc(viewBox, body, defs = "") {
  // Shapes reused via <use> need pathLength on the original for draw-on animation.
  defs = defs.replace(/<path id="/g, '<path pathLength="1" id="');
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${viewBox}">${defs ? `<defs>${defs}</defs>` : ""}${body}</svg>`;
}

/** A small rosette (flower) centred at the origin. */
export function rosette(id, r, petals, shape, colors) {
  const p = PETALS[shape](r, r * 0.4);
  const defs = `<path id="${id}" d="${p}"/>`;
  let body = "";
  for (let i = 0; i < petals; i++) {
    const a = n((i * 360) / petals);
    body += `<use href="#${id}" transform="rotate(${a})" ${fill(colors.fill, 0.85)}/>`;
    body += `<use href="#${id}" transform="rotate(${a})" ${stroke(colors.line, Math.max(0.6, r * 0.06))}/>`;
  }
  body += `<circle r="${n(r * 0.28)}" ${fill(colors.line)}/>`;
  return { defs, body };
}

/** Cartesian product helper for parameter grids. */
export function* grid(spec) {
  const keys = Object.keys(spec);
  const idx = keys.map(() => 0);
  for (;;) {
    yield Object.fromEntries(keys.map((k, i) => [k, spec[k][idx[i]]]));
    let i = keys.length - 1;
    while (i >= 0 && ++idx[i] === spec[keys[i]].length) idx[i--] = 0;
    if (i < 0) return;
  }
}

/** Take `count` evenly spread items from a list (stable, no randomness). */
export function spread(list, count) {
  if (list.length <= count) return list;
  const out = [];
  const step = list.length / count;
  for (let i = 0; i < count; i++) out.push(list[Math.floor(i * step)]);
  return out;
}

/** Seeded shuffle, then take the first `count`: spreads picks across all parameters. */
export function sample(list, count, seed) {
  const r = rng(seed);
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r.next() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, count);
}
