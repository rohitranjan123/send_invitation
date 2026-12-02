import { z } from "zod";
import { addDevMessage } from "@/lib/dev/inbox";
import { readJson, shortId, writeJson } from "@/lib/growth/store";
import { CONTACT } from "@/lib/site/contact";

const bodySchema = z.object({
  name: z.string().trim().min(1, "Please add your name").max(80),
  phone: z.string().trim().max(20).optional().default(""),
  email: z.string().trim().max(120).optional().default(""),
  topic: z.enum(["design", "order", "payment", "custom", "partnership", "other"]),
  message: z.string().trim().min(5, "Please write a little more").max(2000),
  orderRef: z.string().trim().max(40).optional().default(""),
  /** Hidden field: bots fill it in, people don't. */
  website: z.string().max(0).optional(),
});

export type ContactMessage = z.infer<typeof bodySchema> & { id: string; at: number; status: "new" | "answered" };

/** The contact form: saved for the team, a copy to the support inbox, and a reference for the customer. */
export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Please check the form" }, { status: 400 });
  const m = parsed.data;
  if (!m.phone && !m.email) return Response.json({ error: "Add a phone number or email so we can reply" }, { status: 400 });
  if (m.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m.email)) return Response.json({ error: "Check the email address" }, { status: 400 });

  const entry: ContactMessage = { ...m, id: shortId(8), at: Date.now(), status: "new" };
  const all = readJson<ContactMessage[]>("contact.json", []);
  writeJson("contact.json", [entry, ...all].slice(0, 5000));

  // Development: messages land in /dev/inbox. Live: the support email provider.
  addDevMessage({
    channel: "email",
    to: CONTACT.email,
    kind: "Contact form",
    subject: `[${entry.topic}] ${entry.name} (${entry.id})`,
    text: `${entry.message}\n\nFrom: ${entry.name} · ${entry.phone || "-"} · ${entry.email || "-"}${entry.orderRef ? ` · order ${entry.orderRef}` : ""}`,
  });
  const ack = `Thanks, ${entry.name}! We got your message (ref ${entry.id}) and will reply soon. For anything urgent, WhatsApp us 24×7 on ${CONTACT.phone}.`;
  if (entry.phone) addDevMessage({ channel: "whatsapp", to: entry.phone, kind: "Contact acknowledgement", text: ack });
  else addDevMessage({ channel: "email", to: entry.email, kind: "Contact acknowledgement", subject: "We got your message", text: ack });

  return Response.json({ id: entry.id });
}
