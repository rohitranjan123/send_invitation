import { z } from "zod";
import { getOrder } from "@/lib/commerce/orders";
import { addReview } from "@/lib/reviews/store";

const bodySchema = z.object({
  orderId: z.string(),
  occasion: z.string().max(40),
  rating: z.number().int().min(1).max(5),
  text: z.string().max(400).default(""),
  name: z.string().max(40).default(""),
  city: z.string().max(40).default(""),
  consent: z.boolean(),
});

/** Leave a review. Only paid orders can, so every review is from a real buyer. */
export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid review" }, { status: 400 });
  const order = getOrder(parsed.data.orderId);
  if (!order || order.status !== "paid") return Response.json({ error: "Reviews are for customers who bought an invite" }, { status: 403 });
  const review = addReview({ ...parsed.data, templateId: order.templateId });
  return Response.json({ id: review.id, status: review.status });
}
