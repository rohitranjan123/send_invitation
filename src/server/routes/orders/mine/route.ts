import { editAllowance, ordersForUser } from "@/lib/commerce/orders";
import { currentUser } from "@/server/session";

/** The signed-in customer's paid orders (optionally for one design), so purchases unlock on every device. */
export async function GET(request: Request) {
  const user = await currentUser();
  if (!user) return Response.json([]);
  const templateId = new URL(request.url).searchParams.get("templateId");
  return Response.json(
    ordersForUser(user.id)
      .filter((o) => !templateId || o.templateId === templateId)
      .map((o) => ({ id: o.id, templateId: o.templateId, plan: o.plan, addons: o.addons, status: o.status, edits: editAllowance(o) })),
    { headers: { "Cache-Control": "no-store" } },
  );
}
