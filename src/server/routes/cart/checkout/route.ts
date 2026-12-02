import { z } from "zod";
import { createGroupOrder, razorpayConfigured, testModeAllowed } from "@/lib/commerce/orders";
import { currentUser } from "@/server/session";
import { cartBody, invalidLine } from "../shared";

const body = cartBody.extend({
  attribution: z.object({ source: z.string().max(40), medium: z.string().max(40).optional(), campaign: z.string().max(60).optional(), landing: z.string().max(120), at: z.number() }).nullish(),
});

/** Start paying for the whole cart (one payment). Needs an account, like any purchase. */
export async function POST(request: Request) {
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid request" }, { status: 400 });
  const bad = invalidLine(parsed.data.lines);
  if (bad) return Response.json({ error: bad }, { status: 400 });
  if (!razorpayConfigured() && !testModeAllowed()) return Response.json({ error: "Payments are not set up yet." }, { status: 503 });
  const user = await currentUser();
  if (!user) return Response.json({ error: "Please sign in or create an account to buy." }, { status: 401 });
  try {
    const { lines, attribution, ...rest } = parsed.data;
    const { group, orders } = await createGroupOrder(lines, { ...rest, userId: user.id, attribution: attribution ?? undefined });
    return Response.json({
      groupId: group.id,
      amount: group.amount,
      status: group.status,
      mode: group.provider,
      orders: orders.map((o) => ({ id: o.id, templateId: o.templateId, plan: o.plan, addons: o.addons, status: o.status })),
      razorpay: group.provider === "razorpay" ? { key: process.env.RAZORPAY_KEY_ID, orderId: group.providerOrderId, amountPaise: group.amount * 100 } : null,
    });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Could not start payment" }, { status: 502 });
  }
}
