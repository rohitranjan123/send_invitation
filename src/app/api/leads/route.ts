import { z } from "zod";
import { addLead, CONSENT_TEXT, getDraft } from "@/lib/growth/store";

const bodySchema = z
  .object({
    draftId: z.string(),
    name: z.string().max(60).default(""),
    phone: z.string().max(20).default(""),
    email: z.string().max(120).default(""),
    consent: z.literal(true),
  })
  .refine((b) => b.phone || b.email, { message: "Add a WhatsApp number or an email" });

/** Someone asked us to send them their draft and reminders. Consent is required. */
export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Invalid details" }, { status: 400 });
  const draft = getDraft(parsed.data.draftId);
  if (!draft) return Response.json({ error: "Save your draft first" }, { status: 404 });

  const digits = parsed.data.phone.replace(/\D/g, "");
  const phone = digits.length === 10 ? `91${digits}` : digits; // assume India for 10-digit numbers
  const email = parsed.data.email.trim().toLowerCase();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return Response.json({ error: "Check the email address" }, { status: 400 });
  if (digits && (phone.length < 11 || phone.length > 15)) return Response.json({ error: "Check the WhatsApp number" }, { status: 400 });

  const project = draft.project as { occasion?: string; slides?: { type: string; values?: Record<string, string> }[] };
  const eventDate = project.slides?.find((s) => s.type === "event" && s.values?.date)?.values?.date ?? null;
  const lead = addLead({
    draftId: draft.id,
    templateId: draft.templateId,
    name: parsed.data.name.trim(),
    phone: digits ? phone : "",
    email,
    channels: [...(digits ? (["whatsapp"] as const) : []), ...(email ? (["email"] as const) : [])],
    consentText: CONSENT_TEXT,
    eventDate,
    occasion: project.occasion ?? "",
  });
  return Response.json({ id: lead.id });
}
