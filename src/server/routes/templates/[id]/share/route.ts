import { countShare } from "@/lib/catalog/stats";
import { getTemplate } from "@/lib/templates/registry";

/** Count a share of a design (WhatsApp, copy link or the phone's share sheet). */
export async function POST(_req: Request, ctx: RouteCtx) {
  const { id } = await ctx.params;
  if (!getTemplate(id)) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json({ shares: countShare(id) });
}
