import { editAllowance, getOrder } from "@/lib/commerce/orders";

/** Public status of an order (what it unlocks), for the editor. */
export async function GET(_req: Request, ctx: RouteCtx) {
  const { id } = await ctx.params;
  const order = getOrder(id);
  if (!order) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json({ id: order.id, templateId: order.templateId, plan: order.plan, addons: order.addons, status: order.status, edits: editAllowance(order) });
}
