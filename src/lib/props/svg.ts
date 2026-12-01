import type { CSSProperties } from "react";
import type { PropColors } from "./types";

/**
 * Prefix every id inside an SVG (and the references to them). Needed when
 * several props are inlined in one page, or their <use href="#p1"> would
 * point at another prop's shape.
 */
export function scopeSvgIds(svg: string, prefix: string): string {
  return svg
    .replace(/\bid="([^"]+)"/g, (_, id) => `id="${prefix}-${id}"`)
    .replace(/href="#([^"]+)"/g, (_, id) => `href="#${prefix}-${id}"`)
    .replace(/url\(#([^)]+)\)/g, (_, id) => `url(#${prefix}-${id})`);
}

/** CSS variables that recolour an inlined prop. */
export function propColorStyle(colors: PropColors | undefined): CSSProperties {
  const style: Record<string, string> = {};
  if (!colors) return style;
  for (const [k, v] of Object.entries(colors)) if (v) style[`--${k}`] = v;
  return style as CSSProperties;
}
