import { isFirstOrder } from "@/lib/commerce/orders";
import { cartQuote } from "@/lib/commerce/quote";
import { currentUser } from "@/server/session";
import { cartBody, invalidLine } from "../shared";

/** What the cart costs: each line's sale price, one code discount, credit and the total. */
export async function POST(request: Request) {
  const parsed = cartBody.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid request" }, { status: 400 });
  const bad = invalidLine(parsed.data.lines);
  if (bad) return Response.json({ error: bad }, { status: 400 });
  const user = await currentUser();
  const { lines, ...rest } = parsed.data;
  return Response.json(cartQuote(lines, { ...rest, userId: user?.id, firstOrder: isFirstOrder(user?.id) }));
}
