import { randomUUID } from "node:crypto";
import { z } from "zod";
import { checkKey, getInvite, saveInvite } from "@/lib/invites/store";

const bodySchema = z.union([
  z.object({ key: z.string(), text: z.string().trim().min(1).max(200) }),
  z.object({ key: z.string(), remove: z.string() }),
]);

/** Event-day updates ("Baraat has left!") shown at the top of the guest page. */
export async function POST(request: Request, ctx: RouteContext<"/api/invites/[slug]/updates">) {
  const { slug } = await ctx.params;
  const invite = getInvite(slug);
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success || !checkKey(invite, parsed.data.key)) return Response.json({ error: "Not allowed" }, { status: 403 });
  if ("text" in parsed.data) invite.updates = [{ id: randomUUID(), text: parsed.data.text, at: Date.now() }, ...invite.updates].slice(0, 20);
  else invite.updates = invite.updates.filter((u) => u.id !== (parsed.data as { remove: string }).remove);
  saveInvite(invite);
  return Response.json({ updates: invite.updates });
}
