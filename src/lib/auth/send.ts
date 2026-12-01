import { addDevMessage } from "@/lib/dev/inbox";
import type { Channel } from "./store";

/**
 * Deliver a sign-in code. Each channel uses its provider when configured:
 *   WhatsApp: Meta WhatsApp Cloud API with an approved "authentication" template
 *             (WHATSAPP_TOKEN, WHATSAPP_PHONE_ID, WHATSAPP_OTP_TEMPLATE)
 *   SMS:      MSG91 OTP API (MSG91_AUTH_KEY, MSG91_OTP_TEMPLATE_ID; DLT-registered in India)
 *   Email:    Resend (RESEND_API_KEY, EMAIL_FROM)
 * Without one, in development the code is printed to the server log and
 * shown on the page so the flow can be tested. In production it refuses.
 */
export const providerReady = (c: Channel) =>
  c === "whatsapp"
    ? !!(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_ID && process.env.WHATSAPP_OTP_TEMPLATE)
    : c === "sms"
      ? !!(process.env.MSG91_AUTH_KEY && process.env.MSG91_OTP_TEMPLATE_ID)
      : !!(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

export const devCodesAllowed = () => process.env.NODE_ENV !== "production";

export async function sendCode(channel: Channel, to: string, code: string): Promise<{ dev?: boolean }> {
  if (!providerReady(channel)) {
    if (!devCodesAllowed()) throw new Error("This sign-in method isn't available yet");
    console.log(`[auth] ${channel} code for ${to}: ${code} (development only; no provider configured)`);
    addDevMessage({
      channel,
      to: channel === "email" ? to : `+${to}`,
      kind: "Sign-in code",
      subject: channel === "email" ? `Your sign-in code: ${code}` : undefined,
      text: `${code} is your Invite Studio code. It expires in 10 minutes. Don't share it with anyone.`,
    });
    return { dev: true };
  }
  if (channel === "whatsapp") {
    // https://developers.facebook.com/docs/whatsapp/business-management-api/authentication-templates
    const res = await fetch(`https://graph.facebook.com/v21.0/${process.env.WHATSAPP_PHONE_ID}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to,
        type: "template",
        template: {
          name: process.env.WHATSAPP_OTP_TEMPLATE,
          language: { code: "en" },
          components: [
            { type: "body", parameters: [{ type: "text", text: code }] },
            { type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: code }] },
          ],
        },
      }),
    });
    if (!res.ok) throw new Error("Couldn't send the WhatsApp code");
  } else if (channel === "sms") {
    // https://docs.msg91.com/otp
    const q = new URLSearchParams({ template_id: process.env.MSG91_OTP_TEMPLATE_ID!, mobile: to, otp: code });
    const res = await fetch(`https://control.msg91.com/api/v5/otp?${q}`, { method: "POST", headers: { authkey: process.env.MSG91_AUTH_KEY! } });
    if (!res.ok) throw new Error("Couldn't send the SMS code");
  } else {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM,
        to,
        subject: `Your sign-in code: ${code}`,
        text: `Your Invite Studio code is ${code}. It works for 10 minutes. If you didn't ask for it, you can ignore this email.`,
      }),
    });
    if (!res.ok) throw new Error("Couldn't send the email code");
  }
  return {};
}
