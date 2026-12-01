import { getDraft } from "@/lib/growth/store";

export async function GET(_req: Request, ctx: RouteContext<"/api/drafts/[id]">) {
  const { id } = await ctx.params;
  const d = getDraft(id);
  if (!d) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json(d, { headers: { "Cache-Control": "no-store" } });
}
