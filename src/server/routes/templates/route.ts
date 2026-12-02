import { catalog } from "@/lib/catalog/catalog";
import { resolveTemplateProps } from "@/lib/props/resolve";
import { getTemplate } from "@/lib/templates/registry";

const cache = new Map<string, unknown>();
const full = (id: string) => {
  if (!cache.has(id)) {
    const t = getTemplate(id);
    cache.set(id, t ? resolveTemplateProps(t) : null);
  }
  return cache.get(id);
};

/**
 * Without ?ids: the light catalogue (names, formats, prices, badges, posters).
 * With ?ids=a,b,c: those designs in full, ready to preview (library props inlined).
 */
export async function GET(request: Request) {
  const ids = new URL(request.url).searchParams.get("ids");
  if (!ids) return Response.json(catalog(), { headers: { "Cache-Control": "no-store" } });
  const list = ids
    .split(",")
    .slice(0, 12)
    .map(full)
    .filter(Boolean);
  return Response.json(list, { headers: { "Cache-Control": "public, max-age=300" } });
}
