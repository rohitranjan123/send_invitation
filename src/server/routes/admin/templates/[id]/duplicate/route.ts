import { z } from "zod";
import { duplicateTemplate } from "@/lib/templates/registry";

/** Copy a design under a new id and name. */
export async function POST(request: Request, ctx: RouteCtx) {
  const { id } = await ctx.params;
  const parsed = z.object({ id: z.string().regex(/^[a-z0-9-]{3,60}$/, "Use 3 to 60 lowercase letters, digits and dashes"), name: z.string().min(1).max(60) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Invalid request" }, { status: 400 });
  try {
    return Response.json({ id: duplicateTemplate(id, parsed.data.id, parsed.data.name).id });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : String(e) }, { status: 400 });
  }
}
