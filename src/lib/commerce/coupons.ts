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

export const findCoupon = (code: string) => COUPONS.find((c) => c.code === code.trim().toUpperCase());
