import { readJson, writeJson } from "@/lib/growth/store";

/**
 * Coupon codes. Add a row to run a promotion; codes are case-insensitive.
 * Usage is counted when an order is paid (data/coupon-uses.json).
 *   pct: share off (0.15 = 15%), or flat: rupees off
 *   maxOff: cap on a percentage discount, in rupees
 *   minSpend: the order (after any sale) must be at least this much
 *   firstOrderOnly: only for an account's first purchase
 */
export type Coupon = {
  code: string;
  label: string;
  pct?: number;
  flat?: number;
  maxOff?: number;
  minSpend?: number;
  expires: string; // YYYY-MM-DD, India time, last valid day
  maxUses?: number;
  firstOrderOnly?: boolean;
};

export const COUPONS: Coupon[] = [
  { code: "SHAADI15", label: "15% off (up to ₹300)", pct: 0.15, maxOff: 300, minSpend: 299, expires: "2027-03-31", maxUses: 1000 },
  { code: "FIRST100", label: "₹100 off your first invite", flat: 100, minSpend: 399, expires: "2027-06-30", firstOrderOnly: true },
  { code: "FESTIVE10", label: "10% off", pct: 0.1, expires: "2027-01-31" },
];

const USES = "coupon-uses.json";
const uses = () => readJson<Record<string, string[]>>(USES, {});

export const findCoupon = (code: string) => COUPONS.find((c) => c.code === code.trim().toUpperCase());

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
