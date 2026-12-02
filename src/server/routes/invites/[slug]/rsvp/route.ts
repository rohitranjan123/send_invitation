import { z } from "zod";
import { findUser } from "@/lib/auth/store";
import { addDevMessage } from "@/lib/dev/inbox";
import { addRsvp, getInvite } from "@/lib/invites/store";

const bodySchema = z.object({
  name: z.string().trim().min(1).max(80),
  phone: z.string().max(20).default(""),
  guests: z.number().int().min(0).max(30),
  attending: z.array(z.string().max(40)).max(12),
  side: z.enum(["bride", "groom", "host", "friend", ""]).default(""),
  message: z.string().max(300).default(""),
  invitedAs: z.string().max(80).default(""),
  /** Honeypot: real people never fill this. */
  website: z.string().max(0).optional(),
});

/** A guest's RSVP. */
export async function POST(request: Request, ctx: RouteCtx) {
  const { slug } = await ctx.params;
  const invite = getInvite(slug);
  if (!invite) return Response.json({ error: "Invite not found" }, { status: 404 });
  if (!invite.rsvpOpen) return Response.json({ error: "Replies are closed for this invite" }, { status: 409 });
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    const nameMissing = parsed.error.issues.some((i) => i.path[0] === "name");
    return Response.json({ error: nameMissing ? "Please add your name" : "Please check your answer and try again" }, { status: 400 });
  }
  const { website: _hp, ...data } = parsed.data;
  void _hp;
  const rsvp = addRsvp(slug, { ...data, phone: data.phone.replace(/[^\d+]/g, ""), guests: data.attending.length ? Math.max(1, data.guests) : 0 });
  // Tell the host (development: the local inbox).
  const host = invite.userId ? findUser({ id: invite.userId }) : undefined;
  if (host?.phone) {
    addDevMessage({
      channel: "whatsapp",
      to: `+${host.phone}`,
      kind: "New guest reply",
      text: data.attending.length ? `${data.name} is coming (${Math.max(1, data.guests)} people). See all replies in your invite dashboard.` : `${data.name} can't make it. See all replies in your invite dashboard.`,
    });
  }
  return Response.json({ id: rsvp.id });
}
