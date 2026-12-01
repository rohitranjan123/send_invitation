import type { Template } from "@/remotion/schema";
import { pickProp, readManifest, readPropSvg } from "./server";
import { scopeSvgIds } from "./svg";

/**
 * Turn every prop layer's id or query into a concrete prop and inline its
 * SVG. Runs on the server (editor page and export API), so the player and
 * renderer get a self-contained template.
 *
 * `overrides` maps "slideType/layerId" to a prop id the user picked instead.
 */
export function resolveTemplateProps(template: Template, overrides: Record<string, string> = {}): Template {
  const { byId } = readManifest();
  const layouts = Object.fromEntries(
    Object.entries(template.layouts).map(([type, layout]) => [
      type,
      {
        ...layout,
        layers: layout.layers.map((layer) => {
          if (layer.kind !== "prop") return layer;
          const key = `${type}/${layer.id}`;
          const chosen = overrides[key] ?? layer.prop;
          const entry =
            (chosen && byId.get(chosen)) ||
            (layer.query ? pickProp({ ...layer.query, seed: layer.query.seed ?? `${template.id}/${key}` }) : undefined);
          if (!entry) return { ...layer, svg: undefined };
          return { ...layer, prop: entry.id, svg: scopeSvgIds(readPropSvg(entry), `${type}-${layer.id}`) };
        }),
      },
    ]),
  ) as Template["layouts"];
  return { ...template, layouts };
}
