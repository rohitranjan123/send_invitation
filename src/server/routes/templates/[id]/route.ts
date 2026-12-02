import { resolveTemplateProps } from "@/lib/props/resolve";
import { getTemplate } from "@/lib/templates/registry";

/** One design in full, for the preview window. */
export async function GET(_req: Request, ctx: RouteCtx) {
  const { id } = await ctx.params;
  const t = getTemplate(id);
  if (!t) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json(resolveTemplateProps(t), { headers: { "Cache-Control": "public, max-age=300" } });
}
