import { z } from "zod";
import { signIn } from "@/lib/auth/session";
import { normaliseEmail, normalisePhone, publicUser, upsertUser, verifyOtp } from "@/lib/auth/store";

const bodySchema = z.object({
  channel: z.enum(["whatsapp", "sms", "email"]),
  to: z.string().min(3).max(120),
  code: z.string().regex(/^\d{6}$/, "Enter the 6-digit code"),
  name: z.string().max(60).optional(),
});

/** Check a sign-in code; creates the account on first sign-in. */
export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Invalid request" }, { status: 400 });
  const { channel, code, name } = parsed.data;
  const to = channel === "email" ? normaliseEmail(parsed.data.to) : normalisePhone(parsed.data.to);
  if (!to || !verifyOtp(channel, to, code)) return Response.json({ error: "That code isn't right or has expired" }, { status: 401 });
  const user = upsertUser(channel === "email" ? { email: to, name } : { phone: to, name });
  await signIn(user.id);
  return Response.json({ user: publicUser(user) });
}
