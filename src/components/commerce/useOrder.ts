"use client";

import { useCallback, useEffect, useState } from "react";
import { unlocksOf, type AddonId, type PlanId, type Unlock } from "@/lib/commerce/config";
import { fetchJsonOnce } from "@/lib/client/fetch-once";

export type Edits = { used: number; allowed: number; left: number };
export type OrderInfo = { id: string; templateId: string; plan: PlanId; addons: AddonId[]; status: "created" | "paid"; edits?: Edits };

const KEY = "invite-orders";

/** Paid order ids per design in this browser (older versions kept one id). */
function readIds(): Record<string, string[]> {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, string | string[]>;
    return Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, Array.isArray(v) ? v : [v]]));
  } catch {
    return {};
  }
}

/** Remember a paid order in this browser (also used by the cart). */
export function rememberOrderId(templateId: string, id: string) {
  try {
    const all = readIds();
    all[templateId] = [...(all[templateId] ?? []).filter((x) => x !== id), id];
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    // Private mode
  }
}

/**
 * The paid orders for a design, remembered in this browser. A design can
 * have several (say a video, then a website added later); what they unlock
 * adds up. The server re-checks the order on every export, so this only
 * drives the screen.
 */
export function useOrder(templateId: string) {
  const [orders, setOrders] = useState<OrderInfo[]>([]);

  useEffect(() => {
    const ids = readIds()[templateId] ?? [];
    let live = true;
    // This browser's orders, plus the account's (bought on another device, or from the cart).
    Promise.all([...ids.map((id) => fetchJsonOnce<OrderInfo>(`/api/orders/${id}`)), fetchJsonOnce<OrderInfo[]>(`/api/orders/mine?templateId=${encodeURIComponent(templateId)}`)]).then((res) => {
      if (!live) return;
      const mine = (res.pop() as OrderInfo[] | null) ?? [];
      const list = [...(res as (OrderInfo | null)[]), ...mine].filter((o): o is OrderInfo => o?.status === "paid");
      const seen = new Set<string>();
      setOrders(list.filter((o) => (seen.has(o.id) ? false : (seen.add(o.id), true))));
    });
    return () => {
      live = false;
    };
  }, [templateId]);

  const remember = useCallback(
    (o: OrderInfo) => {
      try {
        const all = readIds();
        all[templateId] = [...(all[templateId] ?? []).filter((x) => x !== o.id), o.id];
        localStorage.setItem(KEY, JSON.stringify(all));
      } catch {
        // Private mode: the order still works for this session
      }
      setOrders((list) => [...list.filter((x) => x.id !== o.id), o]);
    },
    [templateId],
  );

  /** The order that unlocks something (the latest, if several do). */
  const orderFor = useCallback((u: Unlock) => [...orders].reverse().find((o) => unlocksOf(o.plan, o.addons).includes(u)) ?? null, [orders]);
  const unlocks = useCallback((u: Unlock) => !!orderFor(u), [orderFor]);

  /** Rounds of changes left after purchase, as the server last reported them for an order. */
  const setEdits = useCallback((orderId: string, edits: Edits) => setOrders((list) => list.map((o) => (o.id === orderId ? { ...o, edits } : o))), []);

  return { orders, orderFor, unlocks, remember, setEdits };
}
