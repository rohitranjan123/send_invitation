import { z } from "zod";
import { ADDONS, PLANS, type AddonId, type PlanId } from "@/lib/commerce/config";
import { isFirstOrder } from "@/lib/commerce/orders";
import { priceQuote } from "@/lib/commerce/quote";
import { getTemplate } from "@/lib/templates/registry";
import { currentUser } from "@/server/session";

const bodySchema = z.object({
  templateId: z.string(),
  plan: z.enum(Object.keys(PLANS) as [PlanId, ...PlanId[]]),
  addons: z.array(z.enum(Object.keys(ADDONS) as [AddonId, ...AddonId[]])).max(3).default([]),
  code: z.string().max(20).nullish(),
  ref: z.string().max(12).nullish(),
  creditKey: z.string().max(40).nullish(),
  anonId: z.string().max(40).nullish(),
});

/** The price breakdown checkout shows: exactly what the order will charge. */
export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid request" }, { status: 400 });
  if (!getTemplate(parsed.data.templateId)) return Response.json({ error: "Unknown template" }, { status: 404 });
  const user = await currentUser();
  return Response.json(priceQuote({ ...parsed.data, userId: user?.id, firstOrder: isFirstOrder(user?.id) }));
}
