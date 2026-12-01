/** Colour roles for traced art; safe to use in the browser (no native modules). */
const parseHex = (h: string): [number, number, number] => {
  const n = parseInt(h.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const dist2 = (a: number, b: number, c: number, x: number, y: number, z: number) => (a - x) ** 2 + (b - y) ** 2 + (c - z) ** 2;

/** Theme roles used by every prop (see src/lib/props/types.ts). */
export const ROLES = ["primary", "accent", "metal", "soft"] as const;
export type Role = (typeof ROLES)[number] | "keep";

/** The flat prompt pack's palette, and the role each colour plays. */
export const PROMPT_PALETTE: { hex: string; role: Role }[] = [
  { hex: "#7A1230", role: "primary" },
  { hex: "#F2A900", role: "accent" },
  { hex: "#C9A227", role: "metal" },
  { hex: "#FBEFD5", role: "soft" },
  { hex: "#2F6B3A", role: "keep" },
];

/** Best-guess role for a traced colour: the nearest prompt colour's role. */
export function guessRole(h: string): Role {
  const [r, g, b] = parseHex(h);
  let best = PROMPT_PALETTE[0];
  let bd = Infinity;
  for (const p of PROMPT_PALETTE) {
    const d = dist2(r, g, b, ...parseHex(p.hex));
    if (d < bd) {
      bd = d;
      best = p;
    }
  }
  return bd < 70 ** 2 ? best.role : "keep";
}

/** Swap fixed fills for theme variables, keeping the original as fallback. */
export function applyRoles(svg: string, roles: Record<string, Role>) {
  return svg.replace(/fill="(#[0-9A-F]{6})"/g, (m, c: string) => (roles[c] && roles[c] !== "keep" ? `fill="var(--${roles[c]},${c})"` : m));
}
