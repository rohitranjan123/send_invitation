import { REFERRAL, WELCOME, type AddonId, type PlanId } from "./config";
import { findCoupon } from "./coupons";
import { couponDiscount } from "./coupon-usage";
import { addonPrice, planPrice } from "./prices";
import { balance, walletByCode, walletByKey, walletForUser } from "./referrals";
import { activeSale, salePrice, type Sale } from "./sales";
import { welcomeActive } from "./welcome";
import { ensureSettings } from "@/lib/settings/store";

/**
 * The one place a price is worked out, for both the checkout screen and the
 * order the server creates:
 *   regular price → sale (automatic, up to 30%) → one code discount (the
 *   best of: a coupon or friend's code you entered, a referral link, or the
 *   first-visit offer) → your referral credit → total.
 */
export type QuoteInput = {
  templateId: string;
  plan: PlanId;
  addons: AddonId[];
  /** Typed at checkout: a coupon or a friend's referral code. */
  code?: string | null;
  /** From a referral link (?ref=). */
  ref?: string | null;
  creditKey?: string | null;
  anonId?: string | null;
  userId?: string | null;
  /** Has the buyer paid for anything before? */
  firstOrder: boolean;
  now?: number;
};

export type Discount = { kind: "coupon" | "referral" | "welcome"; code?: string; label: string; amount: number };

export type Quote = {
  regular: number;
  sale: (Pick<Sale, "name" | "pct" | "ends"> & { amount: number }) | null;
  /** After the sale. */
  subtotal: number;
  discount: Discount | null;
  credit: number;
  creditCode?: string;
  total: number;
  /** Why a typed code didn't apply. */
  codeError?: string;
};

export function priceQuote(q: QuoteInput): Quote {
  ensureSettings();
  const now = q.now ?? Date.now();
  const regular = planPrice(q.templateId, q.plan) + q.addons.reduce((s, a) => s + addonPrice(q.templateId, a), 0);
  const s = activeSale(q.templateId, now);
  const subtotal = s ? salePrice(regular, s.pct) : regular;
  const sale = s ? { name: s.name, pct: s.pct, ends: s.ends, amount: regular - subtotal } : null;

  // Buyer's own wallet: from the private credit link, or their account.
  const own = walletByKey(q.creditKey) ?? (q.userId ? walletForUser(q.userId) : undefined);

  // Candidate code discounts; the best one applies (they don't stack).
  const options: Discount[] = [];
  let codeError: string | undefined;
  const typed = q.code?.trim().toUpperCase();
  if (typed) {
    const coupon = findCoupon(typed);
    const friend = walletByCode(typed);
    if (coupon) {
      const r = couponDiscount(coupon, subtotal, { firstOrder: q.firstOrder, now });
      if ("off" in r) options.push({ kind: "coupon", code: coupon.code, label: `Code ${coupon.code}`, amount: r.off });
      else codeError = r.error;
    } else if (friend) {
      if (friend.code === own?.code) codeError = "That's your own referral code; share it with friends instead";
      else options.push({ kind: "referral", code: friend.code, label: `Friend's code ${friend.code}`, amount: Math.min(REFERRAL.friendDiscount, subtotal) });
    } else codeError = "That code isn't valid";
  }
  const link = walletByCode(q.ref);
  if (link && link.code !== own?.code) options.push({ kind: "referral", code: link.code, label: "Friend's referral link", amount: Math.min(REFERRAL.friendDiscount, subtotal) });
  if (q.firstOrder && welcomeActive(q.anonId, now)) options.push({ kind: "welcome", label: `First-order offer (${Math.round(WELCOME.pct * 100)}% off)`, amount: Math.round(subtotal * WELCOME.pct) });
  const discount = options.sort((a, b) => b.amount - a.amount)[0] ?? null;
  if (discount && typed && discount.code !== typed && !codeError) codeError = "A bigger offer is already applied, so this code isn't needed";

  const afterDiscount = subtotal - (discount?.amount ?? 0);
  const credit = own ? Math.max(0, Math.min(balance(own), afterDiscount)) : 0;
  return {
    regular,
    sale,
    subtotal,
    discount,
    credit,
    ...(own && credit > 0 ? { creditCode: own.code } : {}),
    total: afterDiscount - credit,
    ...(codeError ? { codeError } : {}),
  };
}

/* --------------------------------- cart --------------------------------- */

export type CartLine = { key: string; templateId: string; plan: PlanId; addons: AddonId[] };
export type CartQuote = {
  lines: { key: string; regular: number; subtotal: number; sale: Quote["sale"]; total: number }[];
  regular: number;
  subtotal: number;
  discount: Discount | null;
  credit: number;
  creditCode?: string;
  total: number;
  codeError?: string;
};

/**
 * A cart: each design gets its own sale price; then one code discount (the
 * best of coupon, friend's code or link, first-visit offer) on the cart, then
 * credit. Discount and credit are split across the lines in proportion, so
 * every design's order records what was really paid for it.
 */
export function cartQuote(lines: CartLine[], q: Omit<QuoteInput, "templateId" | "plan" | "addons">): CartQuote {
  ensureSettings();
  const per = lines.map((l) => ({ l, p: priceQuote({ ...q, templateId: l.templateId, plan: l.plan, addons: l.addons, code: null, ref: null, creditKey: null, userId: null, anonId: null, firstOrder: false }) }));
  const regular = per.reduce((s, x) => s + x.p.regular, 0);
  const subtotal = per.reduce((s, x) => s + x.p.subtotal, 0);
  // The best single code discount, on the whole cart.
  const now = q.now ?? Date.now();
  const own = walletByKey(q.creditKey) ?? (q.userId ? walletForUser(q.userId) : undefined);
  const options: Discount[] = [];
  let codeError: string | undefined;
  const typed = q.code?.trim().toUpperCase();
  if (typed) {
    const coupon = findCoupon(typed);
    const friend = walletByCode(typed);
    if (coupon) {
      const r = couponDiscount(coupon, subtotal, { firstOrder: q.firstOrder, now });
      if ("off" in r) options.push({ kind: "coupon", code: coupon.code, label: `Code ${coupon.code}`, amount: r.off });
      else codeError = r.error;
    } else if (friend && friend.code !== own?.code) options.push({ kind: "referral", code: friend.code, label: `Friend's code ${friend.code}`, amount: Math.min(REFERRAL.friendDiscount, subtotal) });
    else codeError = friend ? "That's your own referral code; share it with friends instead" : "That code isn't valid";
  }
  const link = walletByCode(q.ref);
  if (link && link.code !== own?.code) options.push({ kind: "referral", code: link.code, label: "Friend's referral link", amount: Math.min(REFERRAL.friendDiscount, subtotal) });
  if (q.firstOrder && welcomeActive(q.anonId, now)) options.push({ kind: "welcome", label: `First-order offer (${Math.round(WELCOME.pct * 100)}% off)`, amount: Math.round(subtotal * WELCOME.pct) });
  const discount = options.sort((a, b) => b.amount - a.amount)[0] ?? null;
  if (discount && typed && discount.code !== typed && !codeError) codeError = "A bigger offer is already applied, so this code isn't needed";
  const afterDiscount = subtotal - (discount?.amount ?? 0);
  const credit = own ? Math.max(0, Math.min(balance(own), afterDiscount)) : 0;
  const total = afterDiscount - credit;

  // Split the total across lines in proportion to their sale prices; the last line takes the rounding.
  let left = total;
  const out = per.map(({ l, p }, i) => {
    const share = i === per.length - 1 ? left : subtotal ? Math.round((p.subtotal / subtotal) * total) : 0;
    left -= share;
    return { key: l.key, regular: p.regular, subtotal: p.subtotal, sale: p.sale, total: share };
  });
  return { lines: out, regular, subtotal, discount, credit, ...(own && credit > 0 ? { creditCode: own.code } : {}), total, ...(codeError ? { codeError } : {}) };
}
