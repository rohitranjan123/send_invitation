/** Mandalas, rangoli, corners and paisleys. */
import { bezier, C, fill, n, PETAL_KEYS, PETALS, rng, rosette, stroke, svgDoc } from "./lib.mjs";

const EVENTS_ALL = ["wedding", "engagement", "reception", "sangeet", "mehendi", "haldi", "diwali", "griha-pravesh", "naming-ceremony", "anniversary"];

/* ------------------------------ mandala ------------------------------ */

/**
 * Concentric rings of petals, dots, scallops and zigzags around a centre.
 * `mode` "mandala" mixes line and filled styles; "rangoli" is always
 * filled with several colours, like floor art.
 */
function buildMandala(seed, mode) {
  const r = rng(seed);
  const sym = r.pick(mode === "rangoli" ? [6, 8, 8, 12, 16] : [6, 8, 8, 10, 12, 12, 16, 16, 24]);
  const style = mode === "rangoli" ? "rangoli" : r.pick(["line", "line", "filled", "duo"]);
  const fills = mode === "rangoli" ? [C.primary, C.accent, C.soft, C.metal] : [C.primary, C.accent];
  const lineW = r.range(0.6, 1.4);
  let defs = "";
  let body = "";
  let outer = 96;
  const shapes = new Set();
  let ringIdx = 0;
  let petalRings = 0;

  if (r.chance(mode === "rangoli" ? 0.5 : 0.15)) {
    body += `<circle r="96" ${fill(style === "rangoli" ? C.soft : C.primary, style === "rangoli" ? 0.5 : 0.15)}/>`;
  }

  while (outer > 16 && ringIdx < 9) {
    const kind =
      ringIdx === 0 && r.chance(0.5)
        ? "circle"
        : r.pick(["petals", "petals", "petals", "petals", "dots", "circle", "scallop", "zigzag", "beads"]);
    ringIdx++;

    if (kind === "petals") {
      const shape = r.pick(PETAL_KEYS);
      shapes.add(shape);
      const count = sym * r.pick([1, 1, 2]);
      const L = Math.min(outer - 10, r.range(12, 28));
      const mid = outer - L / 2;
      const maxW = ((Math.PI * 2 * mid) / count / 2) * 0.95;
      const W = Math.min(maxW, L * r.range(0.28, 0.5));
      const id = `p${ringIdx}`;
      defs += `<path id="${id}" d="${PETALS[shape](L, W)}"/>`;
      const outward = r.chance(0.5);
      const offset = r.chance(0.5) ? 180 / count : 0;
      const fillColor = fills[petalRings % fills.length];
      for (let i = 0; i < count; i++) {
        const a = n((i * 360) / count + offset);
        const t = outward ? `rotate(${a}) translate(0 ${n(-(outer - L))}) rotate(180)` : `rotate(${a}) translate(0 ${n(-outer)})`;
        if (style === "filled" || style === "rangoli") {
          const c = style === "rangoli" && r.chance(0.15) ? fills[(petalRings + 1) % fills.length] : fillColor;
          body += `<use href="#${id}" transform="${t}" ${fill(c, style === "filled" ? 0.9 : 1)}/>`;
        }
        if (style === "duo") body += `<use href="#${id}" transform="${t}" ${fill(C.soft, 0.6)}/>`;
        if (style !== "rangoli" || r.chance(0.3)) body += `<use href="#${id}" transform="${t}" ${stroke(C.metal, lineW)}/>`;
      }
      // Inner vein petal for richer looks
      if (style !== "line" && L > 16 && r.chance(0.5)) {
        const id2 = `q${ringIdx}`;
        defs += `<path id="${id2}" d="${PETALS[shape](L * 0.55, W * 0.45)}"/>`;
        for (let i = 0; i < count; i++) {
          const a = n((i * 360) / count + offset);
          const t = outward
            ? `rotate(${a}) translate(0 ${n(-(outer - L * 0.3 - L * 0.55))}) rotate(180)`
            : `rotate(${a}) translate(0 ${n(-outer + L * 0.3)})`;
          body += `<use href="#${id2}" transform="${t}" ${fill(style === "rangoli" ? C.metal : C.accent, 0.9)}/>`;
        }
      }
      petalRings++;
      outer -= L + r.range(2, 6);
    } else if (kind === "dots" || kind === "beads") {
      const count = sym * r.pick([2, 3, 4]);
      const d = kind === "beads" ? Math.min(3.4, ((Math.PI * 2 * outer) / count) * 0.32) : r.range(1, 2.4);
      const rr = outer - d - 1;
      for (let i = 0; i < count; i++) {
        const a = ((i * 360) / count) * (Math.PI / 180);
        const x = n(Math.sin(a) * rr);
        const y = n(-Math.cos(a) * rr);
        body +=
          kind === "beads"
            ? `<circle cx="${x}" cy="${y}" r="${n(d)}" ${style === "line" ? stroke(C.metal, lineW * 0.7) : fill(fills[i % fills.length])}/>`
            : `<circle cx="${x}" cy="${y}" r="${n(d)}" ${fill(C.metal)}/>`;
      }
      outer -= d * 2 + r.range(2, 4);
    } else if (kind === "circle") {
      body += `<circle r="${n(outer)}" ${stroke(C.metal, lineW * r.pick([1, 1.6]))}/>`;
      if (r.chance(0.5)) body += `<circle r="${n(outer - 3)}" ${stroke(C.metal, lineW * 0.5)}/>`;
      outer -= r.range(4, 7);
    } else if (kind === "scallop") {
      const count = sym * r.pick([2, 3]);
      const R = outer - 3;
      const chord = 2 * R * Math.sin(Math.PI / count);
      let d = "";
      for (let i = 0; i <= count; i++) {
        const a = ((i * 360) / count) * (Math.PI / 180);
        const x = n(Math.sin(a) * R);
        const y = n(-Math.cos(a) * R);
        d += i === 0 ? `M${x} ${y}` : `A${n(chord / 2)} ${n(chord / 2)} 0 0 1 ${x} ${y}`;
      }
      body += `<path d="${d}" ${stroke(C.metal, lineW)}/>`;
      outer -= chord / 2 + 4;
    } else if (kind === "zigzag") {
      const count = sym * r.pick([2, 3]);
      const h = r.range(4, 8);
      let d = "";
      for (let i = 0; i <= count * 2; i++) {
        const a = ((i * 180) / count) * (Math.PI / 180);
        const R = i % 2 === 0 ? outer : outer - h;
        d += `${i === 0 ? "M" : "L"}${n(Math.sin(a) * R)} ${n(-Math.cos(a) * R)}`;
      }
      body += `<path d="${d}Z" ${style === "line" ? stroke(C.metal, lineW) : `${fill(fills[ringIdx % fills.length], 0.8)}`}/>`;
      if (style !== "line") body += `<path d="${d}Z" ${stroke(C.metal, lineW * 0.6)}/>`;
      outer -= h + r.range(2, 4);
    }
  }

  // Centre
  const centreR = Math.max(6, Math.min(outer, 18));
  if (r.chance(0.6)) {
    const ro = rosette("c", centreR, r.pick([5, 6, 8]), r.pick(PETAL_KEYS), {
      fill: style === "line" ? C.soft : C.accent,
      line: C.metal,
    });
    defs += ro.defs;
    body += ro.body;
  } else {
    body += `<circle r="${n(centreR * 0.6)}" ${stroke(C.metal, lineW)}/><circle r="${n(centreR * 0.25)}" ${fill(C.metal)}/>`;
  }

  const density = ringIdx > 6 ? "rich" : ringIdx > 4 ? "medium" : "light";
  return {
    svg: svgDoc("-100 -100 200 200", body, defs),
    params: { sym, style, rings: ringIdx, shapes: [...shapes] },
    tags: [mode, `symmetry-${sym}`, style, density, ...[...shapes].map((s) => `${s}-petal`), "round", "radial"],
    density,
  };
}

export function mandalas(count) {
  const out = [];
  for (let i = 0; out.length < count && i < count * 3; i++) {
    const m = buildMandala(`mandala-${i}`, "mandala");
    out.push({
      category: "mandala",
      subcategory: m.params.style,
      ...m,
      events: EVENTS_ALL,
      orientation: "square",
      layerRole: "background",
      anchor: "center",
    });
  }
  return out;
}

export function rangolis(count) {
  const out = [];
  for (let i = 0; out.length < count && i < count * 3; i++) {
    const m = buildMandala(`rangoli-${i}`, "rangoli");
    out.push({
      category: "rangoli",
      subcategory: "filled",
      ...m,
      events: ["diwali", "griha-pravesh", "wedding", "pongal", "onam", "naming-ceremony"],
      orientation: "square",
      layerRole: "foreground",
      anchor: "center",
    });
  }
  return out;
}

/* ------------------------------ corners ------------------------------ */

/** Vine corner piece for the top-left; mirror it for other corners. */
function buildCorner(seed) {
  const r = rng(seed);
  const vines = r.int(1, 3);
  const leafShape = r.pick(["almond", "lancet", "teardrop", "lotus"]);
  const flowerShape = r.pick(PETAL_KEYS);
  const flowerPetals = r.pick([5, 6, 8]);
  const leafEvery = r.pick([5, 6, 7, 8]);
  const leafSize = r.range(18, 26);
  const paired = r.chance(0.5);
  const lineW = r.range(1.6, 3);
  const filledLeaves = r.chance(0.6);
  const style = filledLeaves ? "filled" : "line";
  let defs = `<path id="lf" d="${PETALS[leafShape](leafSize, leafSize * 0.36)}"/>`;
  let half = "";

  for (let v = 0; v < vines; v++) {
    const off = 8 + v * r.range(14, 24);
    const sag = r.range(-20, 30);
    const len = r.range(150, 196) - v * 30;
    const p0 = [off, off];
    const p1 = [off + len * 0.35, off - 6 + sag * 0.3];
    const p2 = [off + len * 0.65, off + sag];
    const p3 = [off + len, off + sag * 0.4];
    half += `<path d="M${n(p0[0])} ${n(p0[1])}C${n(p1[0])} ${n(p1[1])} ${n(p2[0])} ${n(p2[1])} ${n(p3[0])} ${n(p3[1])}" ${stroke(C.metal, lineW * (v === 0 ? 1 : 0.7))}/>`;
    const leaves = leafEvery + 2;
    let leafFills = "";
    let leafLines = "";
    for (let i = 1; i < leaves; i++) {
      const t = i / leaves;
      const pt = bezier(p0, p1, p2, p3, t);
      const s = n((1 - t * 0.45) * (v === 0 ? 1 : 0.75));
      const sides = paired ? [-50, -130] : [i % 2 ? -50 : -130];
      for (const side of sides) {
        const tr = `translate(${n(pt.x)} ${n(pt.y)}) rotate(${n(pt.angle + side)}) scale(${s})`;
        leafFills += `<use href="#lf" transform="${tr}"/>`;
        leafLines += `<use href="#lf" transform="${tr}"/>`;
      }
      // A bud or small flower now and then along the vine
      if (i % 3 === 0) half += `<circle cx="${n(pt.x)}" cy="${n(pt.y)}" r="${n(3.2 * s)}" ${fill(C.accent)}/>`;
    }
    if (filledLeaves) half += `<g ${fill(C.primary, 0.85)}>${leafFills}</g>`;
    half += `<g ${stroke(C.metal, 1)}>${leafLines}</g>`;
    if (r.chance(0.7)) {
      const ro = rosette(`e${v}`, 10 - v * 2, flowerPetals, flowerShape, { fill: C.accent, line: C.metal });
      defs += ro.defs;
      half += `<g transform="translate(${n(p3[0])} ${n(p3[1])})">${ro.body}</g>`;
    }
  }
  // Mirror across the diagonal so both edges match.
  let body = `${half}<g transform="matrix(0 1 1 0 0 0)">${half}</g>`;
  const ro = rosette("m", r.range(14, 22), flowerPetals, flowerShape, { fill: C.accent, line: C.metal });
  defs += ro.defs;
  const cx = n(r.range(20, 30));
  body += `<g transform="translate(${cx} ${cx})">${ro.body}</g>`;

  return {
    svg: svgDoc("0 0 200 200", body, defs),
    params: { vines, leafShape, flowerShape, flowerPetals, style },
    tags: ["corner", "floral", "vine", style, `${leafShape}-leaf`, `${flowerShape}-flower`],
    density: vines > 2 ? "rich" : vines > 1 ? "medium" : "light",
  };
}

export function corners(count) {
  const out = [];
  for (let i = 0; out.length < count; i++) {
    const c = buildCorner(`corner-${i}`);
    out.push({ category: "corner", subcategory: c.params.style, ...c, events: EVENTS_ALL, orientation: "square", layerRole: "overlay", anchor: "top-left" });
  }
  return out;
}

/* ------------------------------ paisley ------------------------------ */

function buildPaisley(seed) {
  const r = rng(seed);
  const curl = r.range(0.6, 1.3);
  const fat = r.range(0.85, 1.2);
  const inner = r.int(1, 3);
  const pattern = r.pick(["dots", "petals", "lines", "rosette", "none"]);
  const style = r.pick(["line", "filled", "duo"]);
  const lineW = r.range(1.2, 2.2);
  const shape = (k) => {
    const s = 1 - k * 0.14;
    const cx = 50;
    const P = (x, y) => `${n(cx + (x - cx) * s * fat)} ${n(70 + (y - 70) * s)}`;
    return `M${P(50, 135)}C${P(10, 130)} ${P(4, 80)} ${P(24, 52)}C${P(44, 24)} ${P(86, 22)} ${P(92, 52)}C${P(96, 52 + 20 * curl)} ${P(80, 60 + 26 * curl)} ${P(66, 56 + 22 * curl)}C${P(60, 80)} ${P(64, 115)} ${P(50, 135)}Z`;
  };
  let body = "";
  if (style !== "line") body += `<path d="${shape(0)}" ${fill(style === "filled" ? C.primary : C.soft, 0.85)}/>`;
  for (let k = 0; k <= inner; k++) body += `<path d="${shape(k)}" ${stroke(C.metal, k === 0 ? lineW : lineW * 0.6)}/>`;
  const defs = `<path id="pp" d="${PETALS.almond(9, 3.2)}"/>`;
  const spots = [[40, 104], [33, 88], [40, 72], [52, 62], [47, 90], [56, 108], [60, 78]];
  for (const [i, [x, y]] of spots.entries()) {
    if (pattern === "dots") body += `<circle cx="${x}" cy="${y}" r="2.3" ${fill(C.metal)}/>`;
    if (pattern === "petals") body += `<use href="#pp" transform="translate(${x} ${y}) rotate(${i * 50})" ${fill(C.accent)}/>`;
    if (pattern === "lines" && i < 5) body += `<path d="M${x - 6} ${y}Q${x} ${y - 5} ${x + 6} ${y}" ${stroke(C.metal, 1)}/>`;
  }
  let defs2 = defs;
  if (pattern === "rosette") {
    const ro = rosette("ro", 12, 6, r.pick(PETAL_KEYS), { fill: C.accent, line: C.metal });
    defs2 += ro.defs;
    body += `<g transform="translate(46 92)">${ro.body}</g>`;
  }
  body += `<circle cx="${n(50 + 16 * fat)}" cy="${n(58 + 18 * curl)}" r="2.5" ${fill(C.metal)}/>`;
  return {
    svg: svgDoc("0 0 100 140", body, defs2),
    params: { curl: n(curl), fat: n(fat), inner, pattern, style },
    tags: ["paisley", "mango", style, `pattern-${pattern}`],
    density: inner > 2 ? "rich" : "medium",
  };
}

export function paisleys(count) {
  const out = [];
  for (let i = 0; out.length < count; i++) {
    const p = buildPaisley(`paisley-${i}`);
    out.push({ category: "paisley", subcategory: p.params.style, ...p, events: EVENTS_ALL, orientation: "vertical", layerRole: "overlay", anchor: "center" });
  }
  return out;
}
