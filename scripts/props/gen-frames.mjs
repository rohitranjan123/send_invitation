/** Frames, borders, dividers, arches and text frames. */
import { bezier, C, fill, n, PETAL_KEYS, PETALS, rng, rosette, stroke, svgDoc } from "./lib.mjs";

const EVENTS_ALL = ["wedding", "engagement", "reception", "sangeet", "mehendi", "haldi", "diwali", "griha-pravesh", "naming-ceremony", "anniversary", "birthday"];

/** Small motifs, centred at origin, about `s` units across. */
function motif(kind, s, color, id) {
  switch (kind) {
    case "dot":
      return { defs: "", body: `<circle r="${n(s * 0.22)}" ${fill(color)}/>` };
    case "diamond":
      return { defs: "", body: `<path d="M0 ${n(-s / 2)}L${n(s / 3)} 0L0 ${n(s / 2)}L${n(-s / 3)} 0Z" ${fill(color)}/>` };
    case "bead":
      return { defs: "", body: `<ellipse rx="${n(s / 2)}" ry="${n(s / 4)}" ${fill(color)}/>` };
    case "petal": {
      const p = PETALS.almond(s, s * 0.32);
      return { defs: "", body: `<path d="${p}" transform="translate(0 ${n(-s / 2)})" ${fill(color)}/>` };
    }
    case "rosette":
      return rosette(id, s / 2, 6, "almond", { fill: C.accent, line: color });
    case "star":
      return { defs: "", body: `<path d="M0 ${n(-s / 2)}Q${n(s * 0.08)} ${n(-s * 0.08)} ${n(s / 2)} 0Q${n(s * 0.08)} ${n(s * 0.08)} 0 ${n(s / 2)}Q${n(-s * 0.08)} ${n(s * 0.08)} ${n(-s / 2)} 0Q${n(-s * 0.08)} ${n(-s * 0.08)} 0 ${n(-s / 2)}Z" ${fill(color)}/>` };
    case "heart":
      return { defs: "", body: `<path d="M0 ${n(s * 0.35)}C${n(-s * 0.6)} ${n(-s * 0.05)} ${n(-s * 0.3)} ${n(-s * 0.5)} 0 ${n(-s * 0.18)}C${n(s * 0.3)} ${n(-s * 0.5)} ${n(s * 0.6)} ${n(-s * 0.05)} 0 ${n(s * 0.35)}Z" ${fill(color)}/>` };
    default:
      return { defs: "", body: "" };
  }
}

/* ------------------------------ frames ------------------------------ */

const ASPECTS = { "9:16": [900, 1600], "1:1": [1000, 1000], "4:5": [800, 1000], "16:9": [1600, 900] };

function buildFrame(seed) {
  const r = rng(seed);
  const aspect = r.pick(Object.keys(ASPECTS));
  const [W, H] = ASPECTS[aspect];
  const lines = r.int(1, 3);
  const corner = r.pick(["square", "round", "cut", "notch"]);
  const edge = r.pick(["none", "dot", "diamond", "bead", "petal", "star", "heart"]);
  const cornerMotif = r.pick(["none", "rosette", "diamond", "fan", "mandala"]);
  const m = r.range(30, 60);
  const lw = r.range(5, 10);
  let defs = "";
  let body = "";

  const rectPath = (inset, rad) => {
    const x0 = inset, y0 = inset, x1 = W - inset, y1 = H - inset;
    if (corner === "round") return `M${n(x0 + rad)} ${n(y0)}H${n(x1 - rad)}Q${n(x1)} ${n(y0)} ${n(x1)} ${n(y0 + rad)}V${n(y1 - rad)}Q${n(x1)} ${n(y1)} ${n(x1 - rad)} ${n(y1)}H${n(x0 + rad)}Q${n(x0)} ${n(y1)} ${n(x0)} ${n(y1 - rad)}V${n(y0 + rad)}Q${n(x0)} ${n(y0)} ${n(x0 + rad)} ${n(y0)}Z`;
    if (corner === "cut") return `M${n(x0 + rad)} ${n(y0)}H${n(x1 - rad)}L${n(x1)} ${n(y0 + rad)}V${n(y1 - rad)}L${n(x1 - rad)} ${n(y1)}H${n(x0 + rad)}L${n(x0)} ${n(y1 - rad)}V${n(y0 + rad)}Z`;
    if (corner === "notch") return `M${n(x0 + rad)} ${n(y0)}H${n(x1 - rad)}A${n(rad)} ${n(rad)} 0 0 0 ${n(x1)} ${n(y0 + rad)}V${n(y1 - rad)}A${n(rad)} ${n(rad)} 0 0 0 ${n(x1 - rad)} ${n(y1)}H${n(x0 + rad)}A${n(rad)} ${n(rad)} 0 0 0 ${n(x0)} ${n(y1 - rad)}V${n(y0 + rad)}A${n(rad)} ${n(rad)} 0 0 0 ${n(x0 + rad)} ${n(y0)}Z`;
    return `M${n(x0)} ${n(y0)}H${n(x1)}V${n(y1)}H${n(x0)}Z`;
  };
  const gap = r.range(16, 30);
  for (let i = 0; i < lines; i++) {
    body += `<path d="${rectPath(m + i * gap, 30 - i * 6)}" ${stroke(C.metal, i === 0 ? lw : lw * 0.45)}/>`;
  }
  // Edge motifs between the outer two lines (or just inside a single line)
  if (edge !== "none") {
    const inset = lines > 1 ? m + gap / 2 : m + 22;
    const s = lines > 1 ? gap * 0.9 : 22;
    const mo = motif(edge, s, C.metal, "em");
    defs += mo.defs ? mo.defs : "";
    if (mo.body) defs += `<g id="ed">${mo.body}</g>`;
    const step = r.range(36, 60);
    const place = (x, y, a) => (body += `<use href="#ed" transform="translate(${n(x)} ${n(y)}) rotate(${a})"/>`);
    for (let x = inset + 50; x < W - inset - 50; x += step) {
      place(x, inset, 90);
      place(x, H - inset, 90);
    }
    for (let y = inset + 50; y < H - inset - 50; y += step) {
      place(inset, y, 0);
      place(W - inset, y, 0);
    }
  }
  if (cornerMotif !== "none") {
    const cs = r.range(80, 140);
    let c = "";
    if (cornerMotif === "rosette") {
      const ro = rosette("cr", cs / 2, r.pick([6, 8]), r.pick(PETAL_KEYS), { fill: C.accent, line: C.metal });
      defs += ro.defs;
      c = ro.body;
    } else if (cornerMotif === "diamond") {
      c = `<rect x="${n(-cs / 3)}" y="${n(-cs / 3)}" width="${n((cs * 2) / 3)}" height="${n((cs * 2) / 3)}" transform="rotate(45)" ${fill(C.metal)}/><rect x="${n(-cs / 6)}" y="${n(-cs / 6)}" width="${n(cs / 3)}" height="${n(cs / 3)}" transform="rotate(45)" ${fill(C.primary)}/>`;
    } else if (cornerMotif === "fan") {
      for (let k = 0; k < 5; k++) {
        c += `<path d="${PETALS.lancet(cs * 0.7, cs * 0.12)}" transform="rotate(${45 + 90 + (k - 2) * 18})" ${fill(k % 2 ? C.accent : C.metal, 0.9)}/>`;
      }
    } else {
      for (let k = 0; k < 8; k++) c += `<path d="${PETALS.almond(cs * 0.45, cs * 0.13)}" transform="rotate(${k * 45})" ${fill(k % 2 ? C.accent : C.primary, 0.85)}/><path d="${PETALS.almond(cs * 0.45, cs * 0.13)}" transform="rotate(${k * 45})" ${stroke(C.metal, 3)}/>`;
      c += `<circle r="${n(cs * 0.12)}" ${fill(C.accent)}/>`;
    }
    defs += `<g id="cm">${c}</g>`;
    for (const [x, y] of [[m, m], [W - m, m], [m, H - m], [W - m, H - m]]) body += `<use href="#cm" transform="translate(${n(x)} ${n(y)})"/>`;
  }
  return {
    svg: svgDoc(`0 0 ${W} ${H}`, body, defs),
    params: { aspect, lines, corner, edge, cornerMotif },
    tags: ["frame", "border", aspect, `${lines}-line`, `corner-${corner}`, `edge-${edge}`, `corner-motif-${cornerMotif}`],
    density: lines + (edge !== "none" ? 1 : 0) + (cornerMotif !== "none" ? 1 : 0) > 3 ? "rich" : "medium",
    orientation: W > H ? "horizontal" : W < H ? "vertical" : "square",
  };
}

export function frames(count) {
  const out = [];
  for (let i = 0; out.length < count; i++) {
    const f = buildFrame(`frame-${i}`);
    out.push({ category: "frame", subcategory: f.params.aspect, ...f, events: EVENTS_ALL, layerRole: "overlay", anchor: "center" });
  }
  return out;
}

/* ------------------------------ borders ------------------------------ */

function buildBorder(seed) {
  const r = rng(seed);
  const pattern = r.pick(["petal-chain", "diamond-chain", "wave", "scallop", "bead-reel", "leaf-vine", "lotus-row", "temple", "dots"]);
  const rails = r.pick(["none", "single", "double"]);
  const tile = r.range(30, 60);
  const lw = r.range(1.2, 2.6);
  const W = 1000;
  const H = 80;
  const mid = H / 2;
  let defs = "";
  let body = "";
  if (rails !== "none") {
    body += `<path d="M0 ${n(mid - 26)}H${W}M0 ${n(mid + 26)}H${W}" ${stroke(C.metal, lw)}/>`;
    if (rails === "double") body += `<path d="M0 ${n(mid - 31)}H${W}M0 ${n(mid + 31)}H${W}" ${stroke(C.metal, lw * 0.5)}/>`;
  }
  const count = Math.floor(W / tile);
  const t = W / count;
  switch (pattern) {
    case "petal-chain":
    case "lotus-row": {
      const shape = pattern === "lotus-row" ? "lotus" : r.pick(PETAL_KEYS);
      defs += `<path id="b" d="${PETALS[shape](t * 0.9, t * 0.28)}"/>`;
      for (let i = 0; i < count; i++) {
        const x = n(i * t + t / 2);
        const rot = pattern === "lotus-row" ? 180 : 90;
        const y = pattern === "lotus-row" ? mid + t * 0.4 : mid;
        const tr = pattern === "lotus-row" ? `translate(${x} ${n(y)}) rotate(${rot})` : `translate(${n(i * t + t * 0.05)} ${mid}) rotate(-90)`;
        body += `<use href="#b" transform="${tr}" ${fill(i % 2 ? C.accent : C.primary, 0.85)}/><use href="#b" transform="${tr}" ${stroke(C.metal, lw * 0.6)}/>`;
      }
      break;
    }
    case "diamond-chain":
      for (let i = 0; i < count; i++) {
        const x = i * t + t / 2;
        body += `<path d="M${n(x - t / 2)} ${mid}L${n(x)} ${n(mid - 16)}L${n(x + t / 2)} ${mid}L${n(x)} ${n(mid + 16)}Z" ${stroke(C.metal, lw)}/><circle cx="${n(x)}" cy="${mid}" r="${n(t * 0.1)}" ${fill(C.accent)}/>`;
      }
      break;
    case "wave": {
      let d = `M0 ${mid}`;
      for (let i = 0; i < count; i++) d += `q${n(t / 4)} ${-16} ${n(t / 2)} 0t${n(t / 2)} 0`;
      body += `<path d="${d}" ${stroke(C.metal, lw)}/>`;
      for (let i = 0; i < count; i++) body += `<circle cx="${n(i * t + t / 4)}" cy="${n(mid + 9)}" r="2.6" ${fill(C.metal)}/>`;
      break;
    }
    case "scallop": {
      let d = `M0 ${mid}`;
      for (let i = 0; i < count; i++) d += `a${n(t / 2)} ${n(t / 2)} 0 0 1 ${n(t)} 0`;
      body += `<path d="${d}" ${stroke(C.metal, lw)}/>`;
      for (let i = 0; i < count; i++) body += `<circle cx="${n(i * t + t / 2)}" cy="${n(mid - t / 4)}" r="${n(t * 0.08)}" ${fill(C.accent)}/>`;
      break;
    }
    case "bead-reel":
      for (let i = 0; i < count; i++) {
        const x = i * t;
        body += `<ellipse cx="${n(x + t * 0.35)}" cy="${mid}" rx="${n(t * 0.28)}" ry="${n(t * 0.14)}" ${fill(C.metal)}/><circle cx="${n(x + t * 0.82)}" cy="${mid}" r="${n(t * 0.08)}" ${fill(C.accent)}/>`;
      }
      break;
    case "leaf-vine": {
      let d = `M0 ${mid}`;
      for (let i = 0; i < count; i++) d += `q${n(t / 2)} ${i % 2 ? 14 : -14} ${n(t)} 0`;
      body += `<path d="${d}" ${stroke(C.metal, lw)}/>`;
      defs += `<path id="l" d="${PETALS.almond(t * 0.45, t * 0.14)}"/>`;
      for (let i = 0; i < count; i++) {
        const tr = `translate(${n(i * t + t / 2)} ${n(mid + (i % 2 ? 7 : -7))}) rotate(${i % 2 ? 30 : 150})`;
        body += `<use href="#l" transform="${tr}" ${fill(C.primary, 0.8)}/><use href="#l" transform="${tr}" ${stroke(C.metal, 0.8)}/>`;
      }
      break;
    }
    case "temple":
      for (let i = 0; i < count; i++) {
        const x = i * t;
        body += `<path d="M${n(x)} ${n(mid + 18)}L${n(x + t / 2)} ${n(mid - 18)}L${n(x + t)} ${n(mid + 18)}Z" ${fill(i % 2 ? C.primary : C.accent, 0.9)}/><path d="M${n(x)} ${n(mid + 18)}L${n(x + t / 2)} ${n(mid - 18)}L${n(x + t)} ${n(mid + 18)}" ${stroke(C.metal, lw * 0.7)}/>`;
      }
      break;
    case "dots":
      for (let i = 0; i < count * 2; i++) body += `<circle cx="${n(i * (t / 2) + t / 4)}" cy="${mid}" r="${n(i % 2 ? t * 0.06 : t * 0.12)}" ${fill(i % 2 ? C.accent : C.metal)}/>`;
      break;
  }
  return {
    svg: svgDoc(`0 0 ${W} ${H}`, body, defs),
    params: { pattern, rails, tile: n(tile) },
    tags: ["border", "strip", "repeat", pattern, `rails-${rails}`],
    density: rails === "double" ? "rich" : "medium",
  };
}

export function borders(count) {
  const out = [];
  for (let i = 0; out.length < count; i++) {
    const b = buildBorder(`border-${i}`);
    out.push({ category: "border", subcategory: b.params.pattern, ...b, events: EVENTS_ALL, orientation: "horizontal", layerRole: "overlay", anchor: "top" });
  }
  return out;
}

/* ------------------------------ dividers ------------------------------ */

function buildDivider(seed) {
  const r = rng(seed);
  const centre = r.pick(["lotus", "diamond", "rosette", "mandala", "heart", "dots", "fleur"]);
  const lineStyle = r.pick(["single", "double", "tapered", "dotted", "curl"]);
  const side = r.pick(["none", "dot", "diamond", "petal", "star"]);
  const W = 400;
  const H = 80;
  const mid = 44;
  const half = r.range(110, 170);
  let defs = "";
  let body = "";
  const L = (x0, x1, dy = 0, w = 1.4) => `<path d="M${n(x0)} ${n(mid + dy)}H${n(x1)}" ${stroke(C.metal, w)}/>`;
  const cx = W / 2;
  const gapC = 34;
  if (lineStyle === "single") body += L(cx - gapC, cx - half) + L(cx + gapC, cx + half);
  if (lineStyle === "double") body += L(cx - gapC, cx - half, -3) + L(cx - gapC, cx - half + 30, 3, 0.7) + L(cx + gapC, cx + half, -3) + L(cx + gapC, cx + half - 30, 3, 0.7);
  if (lineStyle === "tapered") body += `<path d="M${n(cx - gapC)} ${mid - 2}L${n(cx - half)} ${mid}L${n(cx - gapC)} ${mid + 2}ZM${n(cx + gapC)} ${mid - 2}L${n(cx + half)} ${mid}L${n(cx + gapC)} ${mid + 2}Z" ${fill(C.metal)}/>`;
  if (lineStyle === "dotted") for (let x = gapC + 6; x < half; x += 9) body += `<circle cx="${n(cx - x)}" cy="${mid}" r="1.8" ${fill(C.metal)}/><circle cx="${n(cx + x)}" cy="${mid}" r="1.8" ${fill(C.metal)}/>`;
  if (lineStyle === "curl") {
    body += `<path d="M${n(cx - gapC)} ${mid}C${n(cx - 70)} ${mid - 22} ${n(cx - 100)} ${mid + 18} ${n(cx - half)} ${mid}" ${stroke(C.metal, 1.4)}/>`;
    body += `<path d="M${n(cx + gapC)} ${mid}C${n(cx + 70)} ${mid - 22} ${n(cx + 100)} ${mid + 18} ${n(cx + half)} ${mid}" ${stroke(C.metal, 1.4)}/>`;
  }
  if (side !== "none") {
    const mo = motif(side, 10, C.metal, "sd");
    defs += `<g id="sm">${mo.body}</g>`;
    for (const k of [0.45, 0.75, 1]) {
      body += `<use href="#sm" transform="translate(${n(cx - gapC - (half - gapC) * k)} ${mid})"/><use href="#sm" transform="translate(${n(cx + gapC + (half - gapC) * k)} ${mid})"/>`;
    }
  }
  let c = "";
  if (centre === "lotus") {
    [-64, -32, 0, 32, 64].forEach((a, i) => {
      const p = PETALS.lotus(i === 2 ? 40 : 30, i === 2 ? 11 : 9);
      c += `<path d="${p}" transform="rotate(${180 + a})" ${fill(i % 2 ? C.accent : C.primary, 0.85)}/><path d="${p}" transform="rotate(${180 + a})" ${stroke(C.metal, 1)}/>`;
    });
    c = `<g transform="translate(0 10)">${c}</g>`;
  } else if (centre === "diamond") {
    c = `<path d="M0 -18L14 0L0 18L-14 0Z" ${fill(C.primary)}/><path d="M0 -18L14 0L0 18L-14 0Z" ${stroke(C.metal, 1.4)}/><circle r="4" ${fill(C.metal)}/>`;
  } else if (centre === "rosette") {
    const ro = rosette("dr", 18, r.pick([5, 6, 8]), r.pick(PETAL_KEYS), { fill: C.accent, line: C.metal });
    defs += ro.defs;
    c = ro.body;
  } else if (centre === "mandala") {
    for (let k = 0; k < 12; k++) c += `<path d="${PETALS.almond(18, 5)}" transform="rotate(${k * 30})" ${stroke(C.metal, 0.9)}/>`;
    c += `<circle r="20" ${stroke(C.metal, 0.8)}/><circle r="5" ${fill(C.accent)}/>`;
  } else if (centre === "heart") {
    c = motif("heart", 30, C.accent, "h").body + `<path d="M0 10.5C-18 -1.5 -9 -15 0 -5.4C9 -15 18 -1.5 0 10.5Z" ${stroke(C.metal, 1.2)}/>`;
  } else if (centre === "dots") {
    c = `<circle r="5" ${fill(C.metal)}/><circle cx="-14" r="3" ${fill(C.accent)}/><circle cx="14" r="3" ${fill(C.accent)}/><circle cx="-24" r="2" ${fill(C.metal)}/><circle cx="24" r="2" ${fill(C.metal)}/>`;
  } else {
    c = `<path d="${PETALS.lancet(30, 7)}" transform="rotate(180) translate(0 -6)" ${fill(C.metal)}/><path d="${PETALS.teardrop(22, 7)}" transform="translate(-4 -2) rotate(120)" ${fill(C.metal)}/><path d="${PETALS.teardrop(22, 7)}" transform="translate(4 -2) rotate(-120)" ${fill(C.metal)}/>`;
  }
  body += `<g transform="translate(${cx} ${mid})">${c}</g>`;
  return {
    svg: svgDoc(`0 0 ${W} ${H}`, body, defs),
    params: { centre, lineStyle, side },
    tags: ["divider", "separator", `centre-${centre}`, `line-${lineStyle}`, `side-${side}`],
    density: side !== "none" ? "medium" : "light",
  };
}

export function dividers(count) {
  const out = [];
  for (let i = 0; out.length < count; i++) {
    const d = buildDivider(`divider-${i}`);
    out.push({ category: "divider", subcategory: d.params.centre, ...d, events: EVENTS_ALL, orientation: "horizontal", layerRole: "overlay", anchor: "center" });
  }
  return out;
}

/* ------------------------------ arches ------------------------------ */

function buildArch(seed) {
  const r = rng(seed);
  const shape = r.pick(["ogee", "round", "pointed", "cusped", "trefoil"]);
  const bands = r.int(1, 3);
  const pillars = r.pick(["dots", "lines", "chevrons", "plain"]);
  const scallop = r.chance(0.6);
  const finial = r.chance(0.7);
  const washOpacity = r.pick([0, 0.1, 0.2, 0.35]);
  const W = 200;
  const H = 340;
  const top = 24;
  const springY = r.range(120, 170);

  const outline = (inset) => {
    const x0 = 10 + inset, x1 = W - 10 - inset, t = top + inset * 1.1, s = springY + inset * 0.2;
    const mx = W / 2;
    if (shape === "round") return `M${n(x0)} ${H}L${n(x0)} ${n(s)}A${n((x1 - x0) / 2)} ${n(s - t)} 0 0 1 ${n(x1)} ${n(s)}L${n(x1)} ${H}`;
    if (shape === "pointed") return `M${n(x0)} ${H}L${n(x0)} ${n(s)}Q${n(x0)} ${n(t + 10)} ${n(mx)} ${n(t)}Q${n(x1)} ${n(t + 10)} ${n(x1)} ${n(s)}L${n(x1)} ${H}`;
    if (shape === "trefoil") {
      const rr = (x1 - x0) / 4;
      return `M${n(x0)} ${H}L${n(x0)} ${n(s)}A${n(rr)} ${n(rr)} 0 0 1 ${n(x0 + rr * 1.2)} ${n(s - rr * 1.3)}A${n(rr * 1.1)} ${n(rr * 1.1)} 0 0 1 ${n(x1 - rr * 1.2)} ${n(s - rr * 1.3)}A${n(rr)} ${n(rr)} 0 0 1 ${n(x1)} ${n(s)}L${n(x1)} ${H}`;
    }
    if (shape === "cusped") {
      // Multifoil: small arcs along an ogee curve
      const pts = [];
      const left = [[x0, s], [x0, s - 60], [mx - 40, t + 20], [mx, t]];
      for (let i = 0; i <= 6; i++) pts.push(bezier(left[0], left[1], left[2], left[3], i / 6));
      let d = `M${n(x0)} ${H}L${n(x0)} ${n(s)}`;
      for (let i = 1; i < pts.length; i++) d += `A9 9 0 0 1 ${n(pts[i].x)} ${n(pts[i].y)}`;
      for (let i = pts.length - 2; i >= 0; i--) d += `A9 9 0 0 1 ${n(W - pts[i].x)} ${n(pts[i].y)}`;
      return `${d}L${n(x1)} ${H}`;
    }
    return `M${n(x0)} ${H}L${n(x0)} ${n(s)}C${n(x0)} ${n(s - 60)} ${n(mx - 40)} ${n(t + 46)} ${n(mx)} ${n(t)}C${n(mx + 40)} ${n(t + 46)} ${n(x1)} ${n(s - 60)} ${n(x1)} ${n(s)}L${n(x1)} ${H}`;
  };

  let body = "";
  if (washOpacity) body += `<path d="${outline(0)}Z" ${fill(C.soft, washOpacity)}/>`;
  for (let b = 0; b < bands; b++) body += `<path d="${outline(b * 12)}" ${stroke(C.metal, b === 0 ? 2.4 : 1)}/>`;
  if (scallop && shape !== "cusped") {
    const inset = bands * 12 + 4;
    const left = [[10 + inset, springY], [10 + inset, springY - 50], [W / 2 - 34, top + inset + 40], [W / 2, top + inset * 1.1 + 8]];
    for (let i = 0; i < 7; i++) {
      const p = bezier(left[0], left[1], left[2], left[3], (i + 0.5) / 7);
      body += `<circle cx="${n(p.x)}" cy="${n(p.y)}" r="4" ${stroke(C.metal, 0.8)}/><circle cx="${n(W - p.x)}" cy="${n(p.y)}" r="4" ${stroke(C.metal, 0.8)}/>`;
    }
  }
  const px = [17, W - 17];
  for (const x of px) {
    if (pillars === "dots") for (let y = springY + 20; y < H - 8; y += 19) body += `<circle cx="${x}" cy="${n(y)}" r="1.9" ${fill(C.metal)}/>`;
    if (pillars === "lines") body += `<path d="M${x} ${n(springY + 10)}V${H}" ${stroke(C.metal, 0.8)}/>`;
    if (pillars === "chevrons") for (let y = springY + 20; y < H - 8; y += 16) body += `<path d="M${x - 4} ${n(y)}L${x} ${n(y + 5)}L${x + 4} ${n(y)}" ${stroke(C.metal, 0.8)}/>`;
  }
  if (finial) {
    body += `<g transform="translate(${W / 2} ${top})"><path d="${PETALS.lancet(18, 5)}" transform="rotate(180)" ${fill(C.metal)}/><circle cy="-22" r="2.4" ${fill(C.metal)}/></g>`;
  }
  return {
    svg: svgDoc(`0 0 ${W} ${H}`, body),
    params: { shape, bands, pillars, scallop, finial, washOpacity },
    tags: ["arch", "jharokha", "doorway", `shape-${shape}`, `pillars-${pillars}`, scallop ? "scalloped" : "plain"],
    density: bands > 2 ? "rich" : "medium",
  };
}

export function arches(count) {
  const out = [];
  for (let i = 0; out.length < count; i++) {
    const a = buildArch(`arch-${i}`);
    out.push({ category: "arch", subcategory: a.params.shape, ...a, events: EVENTS_ALL, orientation: "vertical", layerRole: "middle", anchor: "bottom" });
  }
  return out;
}

/* ------------------------------ text frames ------------------------------ */

function buildTextFrame(seed) {
  const r = rng(seed);
  const shape = r.pick(["cartouche", "ribbon", "notched", "oval", "scroll", "pill"]);
  const fillStyle = r.pick(["none", "soft", "primary"]);
  const deco = r.pick(["none", "dots", "rosettes", "leaves", "diamonds"]);
  const W = 400;
  const H = 160;
  let defs = "";
  let d = "";
  if (shape === "cartouche") d = "M60 20H340C340 50 380 50 380 80C380 110 340 110 340 140H60C60 110 20 110 20 80C20 50 60 50 60 20Z";
  if (shape === "ribbon") d = "M40 40H360L340 80L360 120H40L60 80Z";
  if (shape === "notched") d = "M40 20H360L380 40V120L360 140H40L20 120V40Z";
  if (shape === "oval") d = "M200 20C320 20 380 50 380 80C380 110 320 140 200 140C80 140 20 110 20 80C20 50 80 20 200 20Z";
  if (shape === "scroll") d = "M50 30H350C370 30 370 60 350 60V130H50C30 130 30 100 50 100Z";
  if (shape === "pill") d = "M80 30H320A50 50 0 0 1 320 130H80A50 50 0 0 1 80 30Z";
  let body = "";
  if (fillStyle !== "none") body += `<path d="${d}" ${fill(fillStyle === "soft" ? C.soft : C.primary, fillStyle === "soft" ? 0.85 : 0.9)}/>`;
  body += `<path d="${d}" ${stroke(C.metal, 2.4)}/>`;
  if (r.chance(0.5)) body += `<path d="${d}" transform="translate(200 80) scale(0.92 0.84) translate(-200 -80)" ${stroke(C.metal, 0.9)}/>`;
  const sides = [[20, 80], [380, 80]];
  if (deco === "dots") for (const [x, y] of sides) body += `<circle cx="${x}" cy="${y}" r="5" ${fill(C.metal)}/>`;
  if (deco === "diamonds") for (const [x, y] of sides) body += `<path d="M${x} ${y - 9}L${x + 7} ${y}L${x} ${y + 9}L${x - 7} ${y}Z" ${fill(C.accent)}/>`;
  if (deco === "rosettes") {
    const ro = rosette("tr", 12, 6, r.pick(PETAL_KEYS), { fill: C.accent, line: C.metal });
    defs += ro.defs;
    defs += `<g id="trg">${ro.body}</g>`;
    body += `<use href="#trg" transform="translate(200 20)"/><use href="#trg" transform="translate(200 140)"/>`;
  }
  if (deco === "leaves") {
    defs += `<path id="tl" d="${PETALS.almond(22, 7)}"/>`;
    for (const a of [-60, -30, 30, 60]) body += `<use href="#tl" transform="translate(200 20) rotate(${a + 180})" ${fill(C.primary, 0.8)}/><use href="#tl" transform="translate(200 20) rotate(${a + 180})" ${stroke(C.metal, 0.8)}/>`;
  }
  return {
    svg: svgDoc(`0 0 ${W} ${H}`, body, defs),
    params: { shape, fillStyle, deco },
    tags: ["text-frame", "label", "badge", `shape-${shape}`, `fill-${fillStyle}`, `deco-${deco}`],
    density: deco !== "none" ? "medium" : "light",
  };
}

export function textFrames(count) {
  const out = [];
  const seen = new Set();
  for (let i = 0; out.length < count && i < count * 20; i++) {
    const t = buildTextFrame(`textframe-${i}`);
    const key = JSON.stringify(t.params);
    if (seen.has(key)) continue; // few parameters, so skip exact repeats
    seen.add(key);
    out.push({ category: "text-frame", subcategory: t.params.shape, ...t, events: EVENTS_ALL, orientation: "horizontal", layerRole: "foreground", anchor: "center" });
  }
  return out;
}
