import { z } from "zod";
import { addRequest } from "@/lib/service/requests";
import { LANGUAGE_CODES } from "@/remotion/i18n";
import { OCCASION_IDS } from "@/remotion/occasions";

const SERVICE_CONSENT = "Contact me on WhatsApp or email about this request.";

const bodySchema = z
  .object({
    name: z.string().trim().min(1, "Please add your name").max(60),
    phone: z.string().max(20).default(""),
    email: z.string().max(120).default(""),
    occasion: z.enum(OCCASION_IDS as unknown as [string, ...string[]]),
    eventDate: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/).default(""),
    language: z.enum(LANGUAGE_CODES as unknown as [string, ...string[]]),
    format: z.enum(["video", "pdf", "both"]),
    names: z.string().max(120).default(""),
    details: z.string().max(2000).default(""),
    templateId: z.string().max(60).default(""),
    photos: z.array(z.string().regex(/^\/api\/photos\/[a-f0-9]{40}(-cutout\.png|\.webp)$/)).max(5).default([]),
    consent: z.literal(true, { message: "Please allow us to contact you" }),
    website: z.string().max(0).optional(), // honeypot
  })
  .refine((b) => b.phone || b.email, { message: "Add a WhatsApp number or an email" });

/** Someone wants the team to make their invitation. */
export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Please check the form" }, { status: 400 });
  const { website: _hp, consent: _c, ...data } = parsed.data;
  void _hp;
  void _c;
  const digits = data.phone.replace(/\D/g, "");
  const phone = digits.length === 10 ? `91${digits}` : digits;
  const email = data.email.trim().toLowerCase();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return Response.json({ error: "Check the email address" }, { status: 400 });
  if (digits && (phone.length < 11 || phone.length > 15)) return Response.json({ error: "Check the WhatsApp number" }, { status: 400 });
  const r = addRequest({ ...data, format: data.format as "video" | "pdf" | "both", phone: digits ? phone : "", email, consentText: SERVICE_CONSENT });
  return Response.json({ id: r.id });
}
