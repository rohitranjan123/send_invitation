import { z } from "zod";
import { toggleLike } from "@/lib/catalog/stats";
import { getTemplate } from "@/lib/templates/registry";
import { currentUser } from "@/server/session";

/** Like a design, or take the like back. One like per account, or per browser when signed out. */
export async function POST(request: Request, ctx: RouteCtx) {
  const { id } = await ctx.params;
  if (!getTemplate(id)) return Response.json({ error: "Not found" }, { status: 404 });
  const parsed = z.object({ anonId: z.string().regex(/^[0-9a-f-]{36}$/) }).safeParse(await request.json().catch(() => null));
  const user = await currentUser();
  const who = user ? `u:${user.id}` : parsed.success ? `a:${parsed.data.anonId}` : null;
  if (!who) return Response.json({ error: "Invalid request" }, { status: 400 });
  return Response.json(toggleLike(id, who));
}
