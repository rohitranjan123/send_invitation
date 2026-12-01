import { z } from "zod";
import { devCodesAllowed, providerReady, sendCode } from "@/lib/auth/send";
import { createOtp, normaliseEmail, normalisePhone } from "@/lib/auth/store";

const bodySchema = z.object({ channel: z.enum(["whatsapp", "sms", "email"]), to: z.string().min(3).max(120) });

/** Send a 6-digit sign-in code by WhatsApp, SMS or email. */
export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid request" }, { status: 400 });
  const { channel } = parsed.data;
  const to = channel === "email" ? normaliseEmail(parsed.data.to) : normalisePhone(parsed.data.to);
  if (!to) return Response.json({ error: channel === "email" ? "Check the email address" : "Check the mobile number" }, { status: 400 });
  if (!providerReady(channel) && !devCodesAllowed()) return Response.json({ error: "This sign-in method isn't available yet" }, { status: 503 });

  const otp = createOtp(channel, to);
  if ("error" in otp) return Response.json({ error: otp.error }, { status: 429 });
  try {
    const sent = await sendCode(channel, to, otp.code);
    // Development without a provider: show the code so the flow can be tried.
    return Response.json({ ok: true, to, ...(sent.dev ? { devCode: otp.code } : {}) });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Couldn't send the code" }, { status: 502 });
  }
}
