import { z } from "zod";
import { markGroupPaid } from "@/lib/commerce/orders";

const bodySchema = z.union([z.object({ groupId: z.string(), test: z.literal(true) }), z.object({ groupId: z.string(), paymentId: z.string(), signature: z.string() })]);

/** Confirm the cart's payment; every design in it unlocks. */
export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid request" }, { status: 400 });
  try {
    const { groupId, ...proof } = parsed.data;
    const orders = markGroupPaid(groupId, "test" in proof ? { test: true } : proof);
    return Response.json({ orders: orders.map((o) => ({ id: o.id, templateId: o.templateId, plan: o.plan, addons: o.addons, status: o.status })) });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Payment failed" }, { status: 400 });
  }
}
