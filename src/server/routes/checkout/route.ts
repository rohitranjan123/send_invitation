import { z } from "zod";
import { ADDONS, PLANS, type AddonId, type PlanId } from "@/lib/commerce/config";
import { createOrder, razorpayConfigured, testModeAllowed } from "@/lib/commerce/orders";
import { getTemplate } from "@/lib/templates/registry";
import { currentUser } from "@/server/session";
import { FEATURES } from "@/lib/settings/live";

const bodySchema = z.object({
  templateId: z.string(),
  plan: z.enum(Object.keys(PLANS) as [PlanId, ...PlanId[]]),
  addons: z.array(z.enum(Object.keys(ADDONS) as [AddonId, ...AddonId[]])).max(3).default([]),
  draftId: z.string().regex(/^[A-Za-z0-9]{10}$/).optional(),
  ref: z.string().max(12).nullish(),
  creditKey: z.string().max(40).nullish(),
  /** A coupon or a friend's code typed at checkout. */
  code: z.string().max(20).nullish(),
  /** This browser's anonymous id, for the first-visit offer. */
  anonId: z.string().max(40).nullish(),
  /** Where this buyer first came from (utm_source etc.), for the dashboard. */
  attribution: z.object({ source: z.string().max(40), medium: z.string().max(40).optional(), campaign: z.string().max(60).optional(), landing: z.string().max(120), at: z.number() }).nullish(),
});

/** Start a purchase. Prices come from the server, never from the browser. */
export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid request" }, { status: 400 });
  const template = getTemplate(parsed.data.templateId);
  if (!template) return Response.json({ error: "Unknown template" }, { status: 404 });
  // Only what this design comes as: PDF cards and video designs are separate.
  const { plan: p, addons: a } = parsed.data;
  const offered = p === "eventPack" ? template.formats.includes("video") : template.formats.includes(p);
  const switchedOff = (p === "website" && !FEATURES.websiteInvites) || (a.includes("mapQr") && !FEATURES.mapQr);
  if (!offered || switchedOff || (a.includes("matchingPdf") && !template.formats.includes("pdf"))) return Response.json({ error: "This design doesn't come in that format" }, { status: 400 });
  if (!razorpayConfigured() && !testModeAllowed()) {
    return Response.json({ error: "Payments are not set up yet." }, { status: 503 });
  }
  try {
    const { templateId, plan, addons, draftId, ref, creditKey, code, anonId, attribution } = parsed.data;
    const user = await currentUser();
    // Buying needs an account (made at checkout), so the purchase can always be found again.
    if (!user) return Response.json({ error: "Please sign in or create an account to buy." }, { status: 401 });
    const order = await createOrder(templateId, plan, addons, draftId, { ref, code, creditKey, anonId, userId: user.id, attribution: attribution ?? undefined });
    return Response.json({
      orderId: order.id,
      amount: order.amount,
      status: order.status,
      plan: order.plan,
      addons: order.addons,
      mode: order.provider,
      razorpay: order.provider === "razorpay" ? { key: process.env.RAZORPAY_KEY_ID, orderId: order.providerOrderId, amountPaise: order.amount * 100 } : null,
    });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Could not start payment" }, { status: 502 });
  }
}
