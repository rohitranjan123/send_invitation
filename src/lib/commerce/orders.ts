import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { markLeadConverted } from "@/lib/growth/store";
import { LIMITS, PLANS, unlocksOf, type AddonId, type PlanId, type Unlock } from "./config";
import { orderPrice } from "./prices";
import { recordCouponUse } from "./coupon-usage";
import { cartQuote, priceQuote, type CartLine } from "./quote";
import { holdCredit, releaseHolds, settle, walletForUser } from "./referrals";
import { findUser } from "@/lib/auth/store";
import { addDevMessage } from "@/lib/dev/inbox";

/**
 * Orders, stored in data/orders.json for now (swap for a database before
 * launch). An order unlocks watermark-free exports of one template.
 */
export type Order = {
  id: string;
  templateId: string;
  plan: PlanId;
  addons: AddonId[];
  amount: number; // rupees, GST included, after discount and credit
  /** List price before referral discount and credit. */
  price?: number;
  /** Sale applied (name and share off), and the price after it. */
  saleName?: string;
  salePct?: number;
  subtotal?: number;
  /** Referral code that gave a discount, and the amount. */
  ref?: string;
  discount?: number;
  /** Which discount applied: a coupon, a friend's code or link, or the first-visit offer. */
  discountKind?: "coupon" | "referral" | "welcome";
  couponCode?: string;
  /** The buyer's own wallet, and credit spent from it. */
  creditCode?: string;
  credit?: number;
  status: "created" | "paid";
  /** The signed-in buyer, if any. */
  userId?: string;
  /** The server draft this purchase came from, for funnel attribution. */
  draftId?: string;
  provider: "razorpay" | "test" | "credit";
  providerOrderId?: string;
  paymentId?: string;
  createdAt: number;
  paidAt?: number;
  /** Orders bought together from the cart share one payment. */
  groupId?: string;
  /** Where the buyer first came from (utm_source, medium, campaign). */
  attribution?: { source: string; medium?: string; campaign?: string; landing: string; at: number };
  /** Fingerprints of each different version downloaded without a watermark. */
  versions?: string[];
};

const FILE = path.join(/* turbopackIgnore: true */ process.cwd(), "data/orders.json");

function readAll(): Record<string, Order> {
  try {
    return JSON.parse(readFileSync(FILE, "utf8"));
  } catch {
    return {};
  }
}
function writeAll(all: Record<string, Order>) {
  mkdirSync(path.dirname(FILE), { recursive: true });
  writeFileSync(`${FILE}.tmp`, JSON.stringify(all, null, 1));
  renameSync(`${FILE}.tmp`, FILE);
}

export const razorpayConfigured = () => !!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
/** Test checkout (no money moves) only in development and only without real keys. */
export const testModeAllowed = () => process.env.NODE_ENV !== "production" && !razorpayConfigured();

/** Charged from the server-side price table, per design. */
export function priceOf(templateId: string, plan: PlanId, addons: AddonId[]) {
  return orderPrice(templateId, plan, addons);
}

export async function createOrder(
  templateId: string,
  plan: PlanId,
  addons: AddonId[],
  draftId?: string,
  extras: { ref?: string | null; code?: string | null; creditKey?: string | null; userId?: string; anonId?: string | null; attribution?: Order["attribution"] } = {},
): Promise<Order> {
  releaseHolds(extras.creditKey ?? (extras.userId ? walletForUser(extras.userId).creditKey : null));
  const q = priceQuote({
    templateId,
    plan,
    addons,
    code: extras.code,
    ref: extras.ref,
    creditKey: extras.creditKey,
    anonId: extras.anonId,
    userId: extras.userId,
    firstOrder: isFirstOrder(extras.userId),
  });
  const d = q.discount;
  const order: Order = {
    id: randomUUID(),
    templateId,
    plan,
    addons,
    amount: q.total,
    price: q.regular,
    subtotal: q.subtotal,
    ...(q.sale ? { saleName: q.sale.name, salePct: q.sale.pct } : {}),
    ...(d ? { discount: d.amount, discountKind: d.kind } : {}),
    ...(d?.kind === "referral" ? { ref: d.code } : {}),
    ...(d?.kind === "coupon" ? { couponCode: d.code } : {}),
    ...(q.creditCode ? { creditCode: q.creditCode, credit: q.credit } : {}),
    status: "created",
    // Fully covered by credit: nothing to pay.
    provider: q.total === 0 ? "credit" : razorpayConfigured() ? "razorpay" : "test",
    draftId,
    ...(extras.userId ? { userId: extras.userId } : {}),
    ...(extras.attribution ? { attribution: extras.attribution } : {}),
    createdAt: Date.now(),
  };
  if (order.provider === "razorpay") {
    // https://razorpay.com/docs/api/orders/create/
    const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString("base64");
    const res = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
      body: JSON.stringify({ amount: order.amount * 100, currency: "INR", receipt: order.id.slice(0, 40), notes: { templateId, plan } }),
    });
    if (!res.ok) throw new Error(`Payment provider error (${res.status})`);
    order.providerOrderId = (await res.json()).id;
  }
  if (order.creditCode && order.credit) holdCredit(order.creditCode, order.id, order.credit);
  if (order.provider === "credit") {
    order.status = "paid";
    order.paidAt = Date.now();
  }
  const all = readAll();
  all[order.id] = order;
  writeAll(all);
  if (order.status === "paid") afterPaid(order);
  return order;
}

/** No paid order yet for this account (a signed-out buyer counts as new). */
export function isFirstOrder(userId?: string | null) {
  return !userId || !Object.values(readAll()).some((o) => o.userId === userId && o.status === "paid");
}

function afterPaid(order: Order) {
  if (order.draftId) markLeadConverted(order.draftId); // stop reminder messages
  if (order.couponCode) recordCouponUse(order.couponCode, order.id);
  settle(order);
  // Receipt to a signed-in buyer (development: to the local inbox; live: the email/WhatsApp provider).
  const user = order.userId ? findUser({ id: order.userId }) : undefined;
  if (user) {
    const text = `Thank you! Payment of ₹${order.amount} received for ${PLANS[order.plan].name} (order ${order.id.slice(0, 8)}). Download any time from My account. GST included.`;
    if (user.phone) addDevMessage({ channel: "whatsapp", to: `+${user.phone}`, kind: "Payment receipt", text });
    if (user.email) addDevMessage({ channel: "email", to: user.email, kind: "Payment receipt", subject: "Your Invite Studio receipt", text });
  }
}

export function ordersForUser(userId: string): Order[] {
  return Object.values(readAll())
    .filter((o) => o.userId === userId && o.status === "paid")
    .sort((a, b) => (b.paidAt ?? 0) - (a.paidAt ?? 0));
}

export function getOrder(id: string | undefined | null): Order | undefined {
  if (!id || !/^[0-9a-f-]{36}$/.test(id)) return undefined;
  return readAll()[id];
}

/** Check Razorpay's signature (order_id|payment_id, HMAC-SHA256 with the key secret). */
function validSignature(providerOrderId: string, paymentId: string, signature: string) {
  const expected = createHmac("sha256", process.env.RAZORPAY_KEY_SECRET!).update(`${providerOrderId}|${paymentId}`).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function markPaid(id: string, proof: { test: true } | { paymentId: string; signature: string }): Order {
  const all = readAll();
  const order = all[id];
  if (!order) throw new Error("Order not found");
  if (order.status === "paid") return order;
  if ("test" in proof) {
    if (!testModeAllowed() || order.provider !== "test") throw new Error("Test payments are disabled");
  } else {
    if (order.provider !== "razorpay" || !order.providerOrderId || !validSignature(order.providerOrderId, proof.paymentId, proof.signature)) {
      throw new Error("Payment could not be verified");
    }
    order.paymentId = proof.paymentId;
  }
  order.status = "paid";
  order.paidAt = Date.now();
  writeAll(all);
  afterPaid(order);
  return order;
}

/** Does this order remove the watermark for this template and format? */
export function orderUnlocks(order: Order | undefined, templateId: string, format: Unlock) {
  return !!order && order.status === "paid" && order.templateId === templateId && unlocksOf(order.plan, order.addons).includes(format);
}

export type EditAllowance = { used: number; allowed: number; left: number };

export function editAllowance(order: Order): EditAllowance {
  const used = Math.max(0, (order.versions?.length ?? 0) - 1);
  return { used, allowed: LIMITS.freeEdits, left: Math.max(0, LIMITS.freeEdits - used) };
}

/**
 * Before a watermark-free export: is this content already bought, a new
 * edit within the allowance, or past it? `commit` records a new version.
 */
export function checkVersion(orderId: string, fingerprint: string, commit: boolean): { status: "same" | "first" | "edit" | "limit"; allowance: EditAllowance } {
  const all = readAll();
  const order = all[orderId];
  if (!order) throw new Error("Order not found");
  const versions = order.versions ?? [];
  if (versions.includes(fingerprint)) return { status: "same", allowance: editAllowance(order) };
  if (versions.length > LIMITS.freeEdits) return { status: "limit", allowance: editAllowance(order) };
  const status = versions.length === 0 ? "first" : "edit";
  if (commit) {
    order.versions = [...versions, fingerprint];
    writeAll(all);
  }
  return { status, allowance: editAllowance(order) };
}

/** Paid orders per design since a moment (for the "Best seller" badge). */
export function paidCountsByTemplate(since: number): Record<string, number> {
  const out: Record<string, number> = {};
  for (const o of Object.values(readAll())) if (o.status === "paid" && (o.paidAt ?? 0) >= since) out[o.templateId] = (out[o.templateId] ?? 0) + 1;
  return out;
}

/** Every order, newest first (control panel). */
export function allOrders(): Order[] {
  return Object.values(readAll()).sort((a, b) => b.createdAt - a.createdAt);
}

/* --------------------------------- cart --------------------------------- */

export type Group = { id: string; orderIds: string[]; amount: number; provider: Order["provider"]; providerOrderId?: string; status: "created" | "paid" };
const GROUPS = path.join(path.dirname(FILE), "order-groups.json");
const readGroups = (): Record<string, Group> => {
  try {
    return JSON.parse(readFileSync(GROUPS, "utf8"));
  } catch {
    return {};
  }
};
const writeGroups = (g: Record<string, Group>) => {
  mkdirSync(path.dirname(GROUPS), { recursive: true });
  writeFileSync(`${GROUPS}.tmp`, JSON.stringify(g, null, 1));
  renameSync(`${GROUPS}.tmp`, GROUPS);
};

/** Buy everything in the cart with one payment: one order per design (each unlocks its own design), one payment for the total. */
export async function createGroupOrder(
  lines: CartLine[],
  extras: { ref?: string | null; code?: string | null; creditKey?: string | null; userId: string; anonId?: string | null; attribution?: Order["attribution"] },
): Promise<{ group: Group; orders: Order[] }> {
  releaseHolds(extras.creditKey ?? walletForUser(extras.userId).creditKey);
  const q = cartQuote(lines, { code: extras.code, ref: extras.ref, creditKey: extras.creditKey, anonId: extras.anonId, userId: extras.userId, firstOrder: isFirstOrder(extras.userId) });
  const groupId = randomUUID();
  const provider: Order["provider"] = q.total === 0 ? "credit" : razorpayConfigured() ? "razorpay" : "test";
  const d = q.discount;
  const orders: Order[] = lines.map((l, i) => {
    const line = q.lines[i];
    return {
      id: randomUUID(),
      groupId,
      templateId: l.templateId,
      plan: l.plan,
      addons: l.addons,
      amount: line.total,
      price: line.regular,
      subtotal: line.subtotal,
      ...(line.sale ? { saleName: line.sale.name, salePct: line.sale.pct } : {}),
      // The cart-wide discount and credit are recorded on the first line only, so they are counted once.
      ...(i === 0 && d ? { discount: d.amount, discountKind: d.kind } : {}),
      ...(i === 0 && d?.kind === "referral" ? { ref: d.code } : {}),
      ...(i === 0 && d?.kind === "coupon" ? { couponCode: d.code } : {}),
      ...(i === 0 && q.creditCode ? { creditCode: q.creditCode, credit: q.credit } : {}),
      status: "created" as const,
      provider,
      userId: extras.userId,
      ...(extras.attribution ? { attribution: extras.attribution } : {}),
      createdAt: Date.now(),
    };
  });
  const group: Group = { id: groupId, orderIds: orders.map((o) => o.id), amount: q.total, provider, status: "created" };
  if (provider === "razorpay") {
    const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString("base64");
    const res = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
      body: JSON.stringify({ amount: q.total * 100, currency: "INR", receipt: groupId.slice(0, 40), notes: { cart: String(orders.length) } }),
    });
    if (!res.ok) throw new Error(`Payment provider error (${res.status})`);
    group.providerOrderId = (await res.json()).id;
  }
  const first = orders[0];
  if (first?.creditCode && first.credit) holdCredit(first.creditCode, first.id, first.credit);
  const all = readAll();
  for (const o of orders) all[o.id] = o;
  writeAll(all);
  const groups = readGroups();
  groups[groupId] = group;
  writeGroups(groups);
  if (provider === "credit") markGroupPaid(groupId, { credit: true });
  return { group, orders };
}

/** Confirm the cart's one payment and unlock every design in it. */
export function markGroupPaid(groupId: string, proof: { test: true } | { credit: true } | { paymentId: string; signature: string }): Order[] {
  const groups = readGroups();
  const g = groups[groupId];
  if (!g) throw new Error("Order not found");
  const all = readAll();
  if (g.status !== "paid") {
    if ("test" in proof) {
      if (!testModeAllowed() || g.provider !== "test") throw new Error("Test payments are disabled");
    } else if ("credit" in proof) {
      if (g.provider !== "credit") throw new Error("Payment could not be verified");
    } else if (g.provider !== "razorpay" || !g.providerOrderId || !validSignature(g.providerOrderId, proof.paymentId, proof.signature)) {
      throw new Error("Payment could not be verified");
    }
    g.status = "paid";
    writeGroups(groups);
    const now = Date.now();
    for (const id of g.orderIds) {
      const o = all[id];
      if (!o || o.status === "paid") continue;
      o.status = "paid";
      o.paidAt = now;
      if ("paymentId" in proof) o.paymentId = proof.paymentId;
    }
    writeAll(all);
    for (const id of g.orderIds) if (all[id]) afterPaid(all[id]);
  }
  return g.orderIds.map((id) => all[id]).filter(Boolean);
}
