import { z } from "zod";
import { markPaid } from "@/lib/commerce/orders";

const bodySchema = z.union([
  z.object({ orderId: z.string(), test: z.literal(true) }),
  z.object({ orderId: z.string(), paymentId: z.string(), signature: z.string() }),
]);

/** Confirm a payment (Razorpay signature, or a test payment in development). */
export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid request" }, { status: 400 });
  try {
    const { orderId, ...proof } = parsed.data;
    const order = markPaid(orderId, "test" in proof ? { test: true } : proof);
    return Response.json({ orderId: order.id, status: order.status, plan: order.plan, addons: order.addons });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Payment failed" }, { status: 400 });
  }
}
