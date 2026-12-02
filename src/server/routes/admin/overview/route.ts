import { allUsers } from "@/lib/auth/store";
import { allOrders } from "@/lib/commerce/orders";
import { readEvents, readJson } from "@/lib/growth/store";
import { listTemplates } from "@/lib/templates/registry";

const DAY = 86_400_000;

/** The numbers at a glance: sales, buyers, sources, top designs, what needs attention. */
export async function GET() {
  const now = Date.now();
  const paid = allOrders().filter((o) => o.status === "paid");
  const sum = (since: number) => {
    const list = paid.filter((o) => (o.paidAt ?? 0) >= since);
    return { orders: list.length, revenue: list.reduce((s, o) => s + o.amount, 0) };
  };
  const byTemplate = new Map<string, { orders: number; revenue: number }>();
  for (const o of paid) {
    const t = byTemplate.get(o.templateId) ?? { orders: 0, revenue: 0 };
    byTemplate.set(o.templateId, { orders: t.orders + 1, revenue: t.revenue + o.amount });
  }
  const names = new Map(listTemplates({ all: true }).map((t) => [t.id, t.name]));
  const sources = new Map<string, { visits: number; orders: number; revenue: number }>();
  for (const e of readEvents()) {
    if (e.event !== "start_landing" && e.event !== "home_view") continue;
    const src = String(e.props?.source ?? "direct");
    const s = sources.get(src) ?? { visits: 0, orders: 0, revenue: 0 };
    sources.set(src, { ...s, visits: s.visits + 1 });
  }
  for (const o of paid) {
    const src = (o as { attribution?: { source?: string } }).attribution?.source ?? "direct";
    const s = sources.get(src) ?? { visits: 0, orders: 0, revenue: 0 };
    sources.set(src, { ...s, orders: s.orders + 1, revenue: s.revenue + o.amount });
  }
  const messages = readJson<{ status: string }[]>("contact.json", []);
  return Response.json({
    today: sum(now - DAY),
    week: sum(now - 7 * DAY),
    month: sum(now - 30 * DAY),
    all: sum(0),
    customers: allUsers().length,
    newMessages: messages.filter((m) => m.status === "new").length,
    topTemplates: [...byTemplate.entries()].sort((a, b) => b[1].revenue - a[1].revenue).slice(0, 8).map(([id, v]) => ({ id, name: names.get(id) ?? id, ...v })),
    sources: [...sources.entries()].sort((a, b) => b[1].revenue - a[1].revenue || b[1].visits - a[1].visits).slice(0, 12).map(([source, v]) => ({ source, ...v })),
  });
}
