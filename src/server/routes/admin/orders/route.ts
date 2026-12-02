import { allOrders } from "@/lib/commerce/orders";
import { allUsers } from "@/lib/auth/store";

/** Orders with their buyer, newest first. ?status=paid|created */
export async function GET(request: Request) {
  const status = new URL(request.url).searchParams.get("status");
  const users = new Map(allUsers().map((u) => [u.id, u]));
  return Response.json(
    allOrders()
      .filter((o) => !status || o.status === status)
      .slice(0, 1000)
      .map((o) => {
        const u = o.userId ? users.get(o.userId) : undefined;
        return { ...o, buyer: u ? { name: u.name, phone: u.phone, email: u.email } : null };
      }),
  );
}
