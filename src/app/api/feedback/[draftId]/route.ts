import { connection } from "next/server";
import { z } from "zod";
import { getDraft } from "@/lib/growth/store";
import { addFeedback, getFeedback } from "@/lib/invites/store";

/** Family feedback on a shared draft. */
export async function GET(_req: Request, ctx: RouteContext<"/api/feedback/[draftId]">) {
  await connection();
  const { draftId } = await ctx.params;
  return Response.json(getFeedback(draftId), { headers: { "Cache-Control": "no-store" } });
}

const bodySchema = z.object({
  name: z.string().trim().min(1).max(60),
  slideId: z.string().max(40).nullable(),
  text: z.string().max(400).default(""),
  approve: z.boolean().default(false),
});

export async function POST(request: Request, ctx: RouteContext<"/api/feedback/[draftId]">) {
  const { draftId } = await ctx.params;
  if (!getDraft(draftId)) return Response.json({ error: "Draft not found" }, { status: 404 });
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success || (!parsed.data.text && !parsed.data.approve)) return Response.json({ error: "Add your name and a comment" }, { status: 400 });
  return Response.json(addFeedback(draftId, parsed.data));
}
