import { randomBytes } from "node:crypto";
import { readJson, writeJson } from "@/lib/growth/store";
import { REFERRAL } from "./config";

/**
 * Referral codes and credit wallets, one per live invite.
 *  - code: public, goes in links (/start?ref=CODE). Friends get money off.
 *  - creditKey: private, lets the family spend the credit they earned.
 */
export type Wallet = {
  code: string;
  creditKey: string;
  /** The live invite this wallet came with ("" for a wallet made for an account). */
  slug: string;
  /** The account that owns it, when known. */
  userId?: string;
  earned: { orderId: string; amount: number; at: number }[];
  /** pending: held for an unpaid order for 30 minutes, then released. */
  spent: { orderId: string; amount: number; at: number; pending?: boolean }[];
  createdAt: number;
};

const FILE = "referrals.json";
const ABC = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const code = (n: number) => Array.from(randomBytes(n), (b) => ABC[b % ABC.length]).join("");

const all = () => readJson<Record<string, Wallet>>(FILE, {});
const HOLD_MS = 30 * 60_000;
const counts = (e: Wallet["spent"][number], now: number) => !e.pending || now - e.at < HOLD_MS;
export const balance = (w: Wallet, now = Date.now()) => w.earned.reduce((s, e) => s + e.amount, 0) - w.spent.filter((e) => counts(e, now)).reduce((s, e) => s + e.amount, 0);

/** A new checkout replaces any earlier unpaid one, so its hold is released. */
export function releaseHolds(creditKey: string | null | undefined) {
  const own = walletByKey(creditKey);
  if (!own || !own.spent.some((e) => e.pending)) return;
  const w = all();
  w[own.code].spent = w[own.code].spent.filter((e) => !e.pending);
  writeJson(FILE, w);
}

/** Hold credit for an order until it is paid (or the hold runs out). */
export function holdCredit(code: string, orderId: string, amount: number) {
  const w = all();
  const wallet = w[code];
  if (!wallet || amount <= 0) return;
  wallet.spent = wallet.spent.filter((e) => counts(e, Date.now())); // drop expired holds
  wallet.spent.push({ orderId, amount, at: Date.now(), pending: true });
  writeJson(FILE, w);
}
export const validCode = (c: unknown): c is string => typeof c === "string" && /^[A-Z2-9]{6}$/.test(c);

export function walletForInvite(slug: string): Wallet {
  const w = all();
  const existing = Object.values(w).find((x) => x.slug === slug);
  if (existing) return existing;
  let c = code(6);
  while (w[c]) c = code(6);
  const wallet: Wallet = { code: c, creditKey: randomBytes(12).toString("base64url"), slug, earned: [], spent: [], createdAt: Date.now() };
  w[c] = wallet;
  writeJson(FILE, w);
  return wallet;
}

/** Every account gets a referral code (and a wallet for the credit it earns). */
export function walletForUser(userId: string): Wallet {
  const w = all();
  const existing = Object.values(w).find((x) => x.userId === userId);
  if (existing) return existing;
  let c = code(6);
  while (w[c]) c = code(6);
  const wallet: Wallet = { code: c, creditKey: randomBytes(12).toString("base64url"), slug: "", userId, earned: [], spent: [], createdAt: Date.now() };
  w[c] = wallet;
  writeJson(FILE, w);
  return wallet;
}

export const walletByCode = (c: unknown) => (validCode(c) ? all()[c] : undefined);
export const walletByKey = (k: unknown) => (typeof k === "string" && k.length > 10 ? Object.values(all()).find((w) => w.creditKey === k) : undefined);

/** Money off and credit for a purchase, before it is paid. */
export function quote(price: number, ref?: string | null, creditKey?: string | null) {
  const own = walletByKey(creditKey);
  const referrer = walletByCode(ref);
  // No discount for using your own link.
  const refOk = !!referrer && referrer.code !== own?.code;
  const discount = refOk ? Math.min(REFERRAL.friendDiscount, price) : 0;
  const credit = own ? Math.min(balance(own), price - discount) : 0;
  return { discount, credit, amount: price - discount - credit, ref: refOk ? referrer!.code : undefined, creditCode: own && credit > 0 ? own.code : undefined };
}

/** After payment: reward the referrer and spend the buyer's credit. Safe to call twice. */
export function settle(order: { id: string; ref?: string; creditCode?: string; credit?: number }) {
  const w = all();
  let changed = false;
  const referrer = order.ref ? w[order.ref] : undefined;
  if (referrer && !referrer.earned.some((e) => e.orderId === order.id)) {
    referrer.earned.push({ orderId: order.id, amount: REFERRAL.referrerCredit, at: Date.now() });
    changed = true;
  }
  const own = order.creditCode ? w[order.creditCode] : undefined;
  if (own && order.credit) {
    const held = own.spent.find((e) => e.orderId === order.id);
    if (held?.pending) {
      held.pending = false; // the hold becomes a spend, even if it had run out
      changed = true;
    } else if (!held) {
      own.spent.push({ orderId: order.id, amount: order.credit, at: Date.now() });
      changed = true;
    }
  }
  if (changed) writeJson(FILE, w);
}
