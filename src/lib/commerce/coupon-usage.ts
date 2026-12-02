import { readJson, writeJson } from "@/lib/growth/store";
import type { Coupon } from "./coupons";

/** Coupon rules that need the server: how often a code has been used. */
const USES = "coupon-uses.json";
const uses = () => readJson<Record<string, string[]>>(USES, {});


/** Money off for a coupon on an amount, or why it can't be used. */
export function couponDiscount(c: Coupon, amount: number, opts: { firstOrder: boolean; now?: number }): { off: number } | { error: string } {
  const now = opts.now ?? Date.now();
  if (now > Date.parse(`${c.expires}T23:59:59+05:30`)) return { error: "This code has expired" };
  if (c.maxUses && (uses()[c.code]?.length ?? 0) >= c.maxUses) return { error: "This code has been fully used" };
  if (c.firstOrderOnly && !opts.firstOrder) return { error: "This code is for a first purchase only" };
  if (c.minSpend && amount < c.minSpend) return { error: `This code needs an order of at least ₹${c.minSpend}` };
  const off = c.pct ? Math.round(amount * c.pct) : (c.flat ?? 0);
  return { off: Math.min(amount, c.maxOff ? Math.min(off, c.maxOff) : off) };
}

/** Count a use once the order is paid. Safe to call twice. */
export function recordCouponUse(code: string, orderId: string) {
  const u = uses();
  const list = u[code] ?? [];
  if (list.includes(orderId)) return;
  u[code] = [...list, orderId];
  writeJson(USES, u);
}
