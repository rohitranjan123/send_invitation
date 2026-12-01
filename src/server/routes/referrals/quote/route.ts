import { PLANS, type PlanId } from "@/lib/commerce/config";
import { balance, quote, walletByCode, walletByKey } from "@/lib/commerce/referrals";

/** What a referral link and the buyer's own credit take off a price. */
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const plan = q.get("plan") as PlanId | null;
  const price = Number(q.get("price") ?? (plan && PLANS[plan] ? PLANS[plan].price : 0));
  if (!Number.isFinite(price) || price < 0 || price > 100_000) return Response.json({ error: "Invalid price" }, { status: 400 });
  const own = walletByKey(q.get("credit"));
  return Response.json({
    ...quote(price, q.get("ref"), q.get("credit")),
    refValid: !!walletByCode(q.get("ref")),
    creditBalance: own ? balance(own) : 0,
  });
}
