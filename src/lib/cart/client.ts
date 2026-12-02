"use client";

import { useSyncExternalStore } from "react";
import type { AddonId, PlanId } from "@/lib/commerce/config";

/**
 * The cart: designs the customer wants to buy together, with one payment.
 * Kept in this browser, and on the account when signed in, so it follows
 * them to other devices. Each design is personalised in the editor before
 * or after paying; buying unlocks it.
 */
export type CartLine = { key: string; templateId: string; name: string; plan: PlanId; addons: AddonId[] };

const KEY = "cart";
let lines: CartLine[] = [];
let loaded = false;
const listeners = new Set<() => void>();

function read(): CartLine[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
}
function emit(sync = true) {
  try {
    localStorage.setItem(KEY, JSON.stringify(lines));
  } catch {
    // storage unavailable
  }
  for (const l of listeners) l();
  if (sync) fetch("/api/cart", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lines }) }).catch(() => {});
}
function ensure() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  lines = read();
  // Merge the account's saved cart (from another device).
  fetch("/api/cart", { cache: "no-store" })
    .then((r) => (r.ok ? r.json() : { lines: [] }))
    .then((b: { lines: CartLine[] }) => {
      const keys = new Set(lines.map((l) => l.key));
      const extra = (b.lines ?? []).filter((l) => !keys.has(l.key));
      if (extra.length) {
        lines = [...lines, ...extra];
        emit(false);
      }
    })
    .catch(() => {});
}

export const lineKey = (templateId: string, plan: PlanId) => `${templateId}:${plan}`;

export const cart = {
  add(line: Omit<CartLine, "key">) {
    ensure();
    const key = lineKey(line.templateId, line.plan);
    lines = [...lines.filter((l) => l.key !== key), { ...line, key }];
    emit();
  },
  update(key: string, patch: Partial<Omit<CartLine, "key">>) {
    ensure();
    lines = lines.map((l) => (l.key === key ? { ...l, ...patch, key: patch.plan ? lineKey(l.templateId, patch.plan) : l.key } : l));
    emit();
  },
  remove(key: string) {
    ensure();
    lines = lines.filter((l) => l.key !== key);
    emit();
  },
  clear() {
    lines = [];
    emit();
  },
};

const EMPTY: CartLine[] = [];

export function useCart() {
  return useSyncExternalStore(
    (l) => {
      ensure();
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => {
      ensure();
      return lines;
    },
    () => EMPTY,
  );
}
