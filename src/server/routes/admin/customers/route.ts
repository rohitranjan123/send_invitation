import { allUsers } from "@/lib/auth/store";
import { allOrders } from "@/lib/commerce/orders";

/** Accounts with how much they've bought. */
export async function GET() {
  const spend = new Map<string, { orders: number; amount: number }>();
  for (const o of allOrders()) {
    if (o.status !== "paid" || !o.userId) continue;
    const s = spend.get(o.userId) ?? { orders: 0, amount: 0 };
    spend.set(o.userId, { orders: s.orders + 1, amount: s.amount + o.amount });
  }
  return Response.json(
    allUsers()
      .slice(0, 2000)
      .map((u) => ({ id: u.id, name: u.name, phone: u.phone, email: u.email, createdAt: u.createdAt, lastLoginAt: u.lastLoginAt, hasPassword: !!u.passwordHash, ...(spend.get(u.id) ?? { orders: 0, amount: 0 }) })),
  );
}
