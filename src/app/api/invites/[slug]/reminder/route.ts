import { z } from "zod";
import { inviteDetails } from "@/lib/invites/details";
import { cancelReminder, getReminder, REMINDER_CONSENT, saveReminder } from "@/lib/invites/reminders";
import { checkKey, getInvite } from "@/lib/invites/store";
import { projectSchema } from "@/remotion/slides";
import { getTemplate } from "@/remotion/templates";

const bodySchema = z
  .object({
    key: z.string(),
    name: z.string().max(60).default(""),
    phone: z.string().max(20).default(""),
    email: z.string().max(120).default(""),
    consent: z.literal(true),
  })
  .refine((b) => b.phone || b.email, { message: "Add a WhatsApp number or an email" });

export async function GET(request: Request, ctx: RouteContext<"/api/invites/[slug]/reminder">) {
  const { slug } = await ctx.params;
  if (!checkKey(getInvite(slug), new URL(request.url).searchParams.get("key"))) return Response.json({ error: "Not found" }, { status: 404 });
  const r = getReminder(slug);
  return Response.json({ reminder: r ? { eventDate: r.eventDate, channels: r.channels } : null });
}

/** The host asks for one reminder before the date next year. */
export async function POST(request: Request, ctx: RouteContext<"/api/invites/[slug]/reminder">) {
  const { slug } = await ctx.params;
  const invite = getInvite(slug);
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Invalid details" }, { status: 400 });
  if (!checkKey(invite, parsed.data.key)) return Response.json({ error: "Not found" }, { status: 404 });
  const template = getTemplate(invite.templateId);
  const project = projectSchema.safeParse(invite.project);
  if (!template || !project.success) return Response.json({ error: "Invite not found" }, { status: 404 });
  const d = inviteDetails(template, project.data);
  const eventDate = d.events.find((e) => e.date)?.date;
  if (!eventDate) return Response.json({ error: "Add a date to your event first" }, { status: 400 });

  const digits = parsed.data.phone.replace(/\D/g, "");
  const phone = digits.length === 10 ? `91${digits}` : digits;
  const email = parsed.data.email.trim().toLowerCase();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return Response.json({ error: "Check the email address" }, { status: 400 });
  if (digits && (phone.length < 11 || phone.length > 15)) return Response.json({ error: "Check the WhatsApp number" }, { status: 400 });

  saveReminder({
    slug,
    occasion: project.data.occasion,
    names: d.names,
    eventDate,
    name: parsed.data.name.trim(),
    phone: digits ? phone : "",
    email,
    channels: [...(digits ? (["whatsapp"] as const) : []), ...(email ? (["email"] as const) : [])],
    consentText: REMINDER_CONSENT,
  });
  return Response.json({ ok: true, eventDate });
}

export async function DELETE(request: Request, ctx: RouteContext<"/api/invites/[slug]/reminder">) {
  const { slug } = await ctx.params;
  const body = await request.json().catch(() => ({}));
  if (!checkKey(getInvite(slug), body.key)) return Response.json({ error: "Not found" }, { status: 404 });
  cancelReminder(slug);
  return Response.json({ ok: true });
}
