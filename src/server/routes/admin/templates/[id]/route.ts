import { z } from "zod";
import { deleteCustomTemplate, getTemplate, isBuiltIn, readOverrides, saveCustomTemplate, saveOverride } from "@/lib/templates/registry";

const overrideSchema = z.object({
  name: z.string().min(1).max(60).optional(),
  description: z.string().max(300).optional(),
  featured: z.boolean().optional(),
  hidden: z.boolean().optional(),
  tradition: z.enum(["hindu", "muslim", "sikh", "christian", "jain", "general"]).optional(),
  style: z.array(z.enum(["elegant", "minimal", "floral", "royal", "traditional", "modern", "playful", "illustrated"])).max(8).optional(),
  occasions: z.array(z.string()).min(1).optional(),
  addedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  formats: z.array(z.enum(["video", "pdf", "website"])).min(1).optional(),
});

const errorOf = (e: unknown) => {
  const issue = (e as { issues?: { path: (string | number)[]; message: string }[] }).issues?.[0];
  return issue ? `${issue.path.join(" › ")}: ${issue.message}` : e instanceof Error ? e.message : String(e);
};

/** The design's full JSON (for editing) and its control-panel changes. */
export async function GET(_req: Request, ctx: RouteCtx) {
  const { id } = await ctx.params;
  const t = getTemplate(id);
  if (!t) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json({ template: t, override: readOverrides()[id] ?? {}, builtIn: isBuiltIn(id) });
}

/** Change catalogue details or visibility ({ override }), or replace an added design's JSON ({ template }). */
export async function PATCH(request: Request, ctx: RouteCtx) {
  const { id } = await ctx.params;
  if (!getTemplate(id)) return Response.json({ error: "Not found" }, { status: 404 });
  const body = await request.json().catch(() => null);
  try {
    if (body?.template) {
      if (isBuiltIn(id)) return Response.json({ error: "Built-in designs are edited in the code; duplicate it to change its layouts here" }, { status: 400 });
      if (body.template.id !== id) return Response.json({ error: "The id in the JSON must stay the same" }, { status: 400 });
      saveCustomTemplate(body.template);
    }
    if (body?.override) saveOverride(id, overrideSchema.parse(body.override) as never);
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: errorOf(e) }, { status: 400 });
  }
}

/** Delete a design that was added in the control panel. */
export async function DELETE(_req: Request, ctx: RouteCtx) {
  const { id } = await ctx.params;
  try {
    deleteCustomTemplate(id);
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: errorOf(e) }, { status: 400 });
  }
}
