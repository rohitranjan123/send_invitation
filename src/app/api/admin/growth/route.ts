import { connection } from "next/server";
import type { Order } from "@/lib/commerce/orders";
import { FUNNEL_EVENTS, readEvents, readJson, type Lead } from "@/lib/growth/store";

// Local admin data. Put this behind a login before going live.
export async function GET() {
  await connection();
  const since = Date.now() - 30 * 86_400_000;
  const events = readEvents().filter((e) => e.t >= since);
  const funnel = FUNNEL_EVENTS.map((name) => ({ name, visitors: new Set(events.filter((e) => e.event === name).map((e) => e.anonId)).size }));
  const orders = Object.values(readJson<Record<string, Order>>("orders.json", {}));
  const paid = orders.filter((o) => o.status === "paid");
  return Response.json({
    funnel,
    revenue: paid.reduce((s, o) => s + o.amount, 0),
    paidOrders: paid.length,
    leads: readJson<Lead[]>("leads.json", []).sort((a, b) => b.createdAt - a.createdAt).slice(0, 50),
    outbox: readJson<{ id: string; step: string; channel: string; to: string; dueAt: number; status: string }[]>("outbox.json", [])
      .sort((a, b) => a.dueAt - b.dueAt)
      .slice(-100),
  });
}
