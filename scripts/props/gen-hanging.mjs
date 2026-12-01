/** Torans (door garlands), hanging strings and icons. */
import { C, fill, n, PETALS, rng, stroke, svgDoc } from "./lib.mjs";

const EVENTS_ALL = ["wedding", "engagement", "reception", "sangeet", "mehendi", "haldi", "diwali", "griha-pravesh", "naming-ceremony", "anniversary"];

/** One hanging element at the origin, hanging down `len` units. */
function dangle(kind, len, r) {
  let s = `<path d="M0 0V${n(len)}" ${stroke(C.metal, 1)}/>`;
  const beads = Math.floor(len / 22);
  for (let i = 1; i < beads; i++) s += `<circle cy="${n(i * 22)}" r="${n(r.range(2.5, 4))}" ${fill(i % 2 ? C.metal : C.accent)}/>`;
  const y = len;
  if (kind === "bell") s += `<path d="M-13 ${n(y + 30)}C-13 ${n(y + 10)} -8 ${n(y + 2)} 0 ${n(y)}C8 ${n(y + 2)} 13 ${n(y + 10)} 13 ${n(y + 30)}Z" ${fill(C.metal)}/><circle cy="${n(y + 35)}" r="3.5" ${fill(C.accent)}/>`;
  if (kind === "marigold") {
    for (let k = 0; k < 3; k++) s += `<circle cy="${n(y + 8 + k * 15)}" r="${n(9 - k)}" ${fill(k % 2 ? C.accent : C.primary)}/>`;
  }
  if (kind === "leaf") s += `<path d="${PETALS.lancet(34, 9)}" transform="translate(0 ${n(y)})" ${fill(C.primary, 0.9)}/><path d="M0 ${n(y)}V${n(y + 34)}" ${stroke(C.metal, 0.6)}/>`;
  if (kind === "tassel") s += `<path d="M-7 ${n(y)}L7 ${n(y)}L10 ${n(y + 30)}L-10 ${n(y + 30)}Z" ${fill(C.accent)}/><circle cy="${n(y)}" r="5" ${fill(C.metal)}/>`;
  if (kind === "lotus") s += `<path d="${PETALS.lotus(20, 7)}" transform="translate(0 ${n(y)})" ${fill(C.accent)}/><path d="${PETALS.lotus(16, 5)}" transform="translate(0 ${n(y)}) rotate(-30)" ${fill(C.primary)}/><path d="${PETALS.lotus(16, 5)}" transform="translate(0 ${n(y)}) rotate(30)" ${fill(C.primary)}/>`;
  if (kind === "diya") s += `<path d="M-14 ${n(y + 6)}Q0 ${n(y + 24)} 14 ${n(y + 6)}Z" ${fill(C.metal)}/><path d="M0 ${n(y + 6)}C-5 ${n(y - 2)} -2 ${n(y - 8)} 0 ${n(y - 14)}C2 ${n(y - 8)} 5 ${n(y - 2)} 0 ${n(y + 6)}Z" ${fill(C.accent)}/>`;
  return s;
}
const DANGLES = ["bell", "marigold", "leaf", "tassel", "lotus", "diya"];

function buildToran(seed) {
  const r = rng(seed);
  const items = r.int(7, 15);
  const kinds = r.chance(0.5) ? [r.pick(DANGLES)] : [r.pick(DANGLES), r.pick(DANGLES)];
  const profile = r.pick(["even", "alternate", "v", "u"]);
  const swag = r.chance(0.6);
  const W = 1000;
  let body = "";
  const xs = Array.from({ length: items }, (_, i) => 40 + (i * (W - 80)) / (items - 1));
  if (swag) {
    let d = `M${n(xs[0])} 20`;
    for (let i = 1; i < xs.length; i++) d += `Q${n((xs[i - 1] + xs[i]) / 2)} 48 ${n(xs[i])} 20`;
    body += `<path d="${d}" ${stroke(C.metal, 4)}/>`;
    // Marigold string along the swag
    for (let i = 1; i < xs.length; i++) for (let k = 1; k < 4; k++) {
      const t = k / 4;
      const x = xs[i - 1] + (xs[i] - xs[i - 1]) * t;
      const y = 20 + 28 * 2 * t * (1 - t);
      body += `<circle cx="${n(x)}" cy="${n(y)}" r="9" ${fill(k % 2 ? C.accent : C.primary)}/>`;
    }
  } else {
    body += `<path d="M0 20H${W}" ${stroke(C.metal, 5)}/>`;
  }
  xs.forEach((x, i) => {
    const mid = (items - 1) / 2;
    const dist = Math.abs(i - mid) / mid;
    const len = profile === "even" ? 90 : profile === "alternate" ? (i % 2 ? 60 : 110) : profile === "v" ? 140 - dist * 90 : 50 + dist * 90;
    body += `<g transform="translate(${n(x)} 20) scale(1.9)">${dangle(kinds[i % kinds.length], len / 1.9 * 1.6, r)}</g>`;
    body += `<circle cx="${n(x)}" cy="20" r="9" ${fill(C.metal)}/>`;
  });
  return {
    svg: svgDoc(`0 0 ${W} 360`, body),
    params: { items, kinds, profile, swag },
    tags: ["toran", "garland", "door-hanging", `profile-${profile}`, ...kinds, swag ? "swag" : "straight"],
    density: items > 11 ? "rich" : "medium",
  };
}

export function torans(count) {
  const out = [];
  for (let i = 0; out.length < count; i++) {
    const t = buildToran(`toran-${i}`);
    out.push({ category: "toran", subcategory: t.params.kinds[0], ...t, events: EVENTS_ALL, orientation: "horizontal", layerRole: "overlay", anchor: "top" });
  }
  return out;
}

function buildHanging(seed) {
  const r = rng(seed);
  const kind = r.pick(DANGLES);
  const len = r.range(160, 320);
  const body = `<g transform="translate(30 0)">${dangle(kind, len, r)}</g>`;
  return {
    svg: svgDoc(`0 0 60 ${n(len + 50)}`, body),
    params: { kind, len: Math.round(len / 20) * 20 },
    tags: ["hanging", "string", kind, len > 250 ? "long" : "short"],
    density: "light",
  };
}

export function hangings(count) {
  const out = [];
  for (let i = 0; out.length < count; i++) {
    const h = buildHanging(`hanging-${i}`);
    out.push({ category: "hanging", subcategory: h.params.kind, ...h, events: EVENTS_ALL, orientation: "vertical", layerRole: "overlay", anchor: "top" });
  }
  return out;
}

/* ------------------------------ icons ------------------------------ */

/** Hand-written icon outlines on a 100 x 100 grid. */
const ICONS = {
  calendar: { d: "M20 28H80V82H20ZM20 42H80M34 20V34M66 20V34", dots: [[35, 55], [50, 55], [65, 55], [35, 69], [50, 69]], events: ["all"] },
  clock: { d: "M50 18A32 32 0 1 1 49.9 18ZM50 32V50L63 58", events: ["all"] },
  pin: { d: "M50 86C50 86 24 60 24 42A26 26 0 0 1 76 42C76 60 50 86 50 86ZM50 32A10 10 0 1 1 49.9 32Z", events: ["all"] },
  heart: { d: "M50 80C14 56 20 26 38 24C46 23 50 30 50 34C50 30 54 23 62 24C80 26 86 56 50 80Z", events: ["wedding", "engagement", "anniversary"] },
  rings: { d: "M40 40A20 20 0 1 1 39.9 40ZM60 40A20 20 0 1 1 59.9 40ZM34 30L40 22L46 30", events: ["wedding", "engagement", "anniversary"] },
  phone: { d: "M30 20H46L50 36L42 42C46 52 52 58 60 60L66 52L82 56V70C82 76 76 80 70 80C42 78 22 58 20 30C20 24 24 20 30 20Z", events: ["all"] },
  envelope: { d: "M16 28H84V74H16ZM16 28L50 54L84 28", events: ["all"] },
  camera: { d: "M18 34H34L40 26H60L66 34H82V76H18ZM50 42A12 12 0 1 1 49.9 42Z", events: ["all"] },
  music: { d: "M40 70V26L76 20V64M40 70A9 9 0 1 1 39.9 70ZM76 64A9 9 0 1 1 75.9 64Z", events: ["sangeet", "reception", "birthday"] },
  gift: { d: "M20 40H80V54H20ZM24 54H76V84H24ZM50 40V84M50 40C40 24 26 30 34 40M50 40C60 24 74 30 66 40", events: ["birthday", "anniversary", "naming-ceremony"] },
  cake: { d: "M22 82H78V56H22ZM22 66C30 72 38 60 50 66C62 72 70 60 78 66M30 56V46H70V56M50 46V34M50 28C47 24 50 20 50 20C50 20 53 24 50 28", events: ["birthday", "anniversary"] },
  diya: { d: "M18 58C24 76 76 76 82 58ZM18 58H82M50 52C42 42 46 32 50 22C54 32 58 42 50 52Z", events: ["diwali", "griha-pravesh", "wedding"] },
  kalash: { d: "M34 32H66L62 40C76 46 80 60 72 72C66 80 34 80 28 72C20 60 24 46 38 40ZM36 32C32 22 40 16 50 16C60 16 68 22 64 32M30 54H70", events: ["griha-pravesh", "wedding", "naming-ceremony"] },
  house: { d: "M18 50L50 22L82 50M26 44V82H74V44M42 82V62H58V82", events: ["griha-pravesh"] },
  balloon: { d: "M50 16C66 16 74 30 70 44C66 58 56 64 50 64C44 64 34 58 30 44C26 30 34 16 50 16ZM50 64L46 70H54ZM50 70C44 78 56 82 50 90", events: ["birthday", "naming-ceremony"] },
  cradle: { d: "M22 46H78C78 66 66 76 50 76C34 76 22 66 22 46ZM30 46C30 30 42 22 56 24M34 76L28 86M66 76L72 86", events: ["naming-ceremony"] },
};

export function icons() {
  const out = [];
  for (const [name, icon] of Object.entries(ICONS)) {
    for (const style of ["line", "filled", "duo", "badge"]) {
      for (const weight of ["light", "bold"]) {
        const w = weight === "bold" ? 5 : 3;
        let body = "";
        if (style === "badge") body += `<circle cx="50" cy="50" r="46" ${fill(C.primary)}/><circle cx="50" cy="50" r="42" ${stroke(C.metal, 1.5)}/>`;
        const scale = style === "badge" ? `transform="translate(50 50) scale(0.62) translate(-50 -50)"` : "";
        let g = "";
        if (style === "filled") g += `<path d="${icon.d}" ${fill(C.primary)} fill-rule="evenodd"/>`;
        if (style === "duo") g += `<path d="${icon.d}" ${fill(C.soft, 0.9)} fill-rule="evenodd"/>`;
        g += `<path d="${icon.d}" ${stroke(style === "filled" ? C.metal : C.metal, w)}/>`;
        for (const [x, y] of icon.dots ?? []) g += `<circle cx="${x}" cy="${y}" r="${w * 0.9}" ${fill(C.metal)}/>`;
        body += `<g ${scale}>${g}</g>`;
        out.push({
          category: "icon",
          subcategory: name,
          svg: svgDoc("0 0 100 100", body),
          params: { name, style, weight },
          tags: ["icon", name, style, weight],
          density: "light",
          events: icon.events[0] === "all" ? [...EVENTS_ALL, "birthday"] : icon.events,
          orientation: "square",
          layerRole: "foreground",
          anchor: "center",
        });
      }
    }
  }
  return out;
}
