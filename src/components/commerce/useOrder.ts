"use client";

import { useCallback, useEffect, useState } from "react";
import { unlocksOf, type AddonId, type PlanId } from "@/lib/commerce/config";
import { fetchJsonOnce } from "@/lib/client/fetch-once";

export type Edits = { used: number; allowed: number; left: number };
type OrderInfo = { id: string; templateId: string; plan: PlanId; addons: AddonId[]; status: "created" | "paid"; edits?: Edits };

const KEY = "invite-orders";

function readIds(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}");
  } catch {
    return {};
  }
}

/**
 * The paid order (if any) for a template, remembered in this browser.
 * The server re-checks the order on every export, so this only drives the UI.
 */
export function useOrder(templateId: string) {
  const [order, setOrder] = useState<OrderInfo | null>(null);

  useEffect(() => {
    const id = readIds()[templateId];
    if (!id) return;
    let live = true;
    fetchJsonOnce<OrderInfo>(`/api/orders/${id}`).then((o) => live && o?.status === "paid" && setOrder(o));
    return () => {
      live = false;
    };
  }, [templateId]);

  const remember = useCallback(
    (o: OrderInfo) => {
      try {
        localStorage.setItem(KEY, JSON.stringify({ ...readIds(), [templateId]: o.id }));
      } catch {
        // Private mode: the order still works for this session
      }
      setOrder(o);
    },
    [templateId],
  );

  /** Rounds of changes left after purchase, as the server last reported them. */
  const setEdits = useCallback((edits: Edits) => setOrder((o) => (o ? { ...o, edits } : o)), []);

  const unlocks = useCallback((f: "video" | "pdf") => !!order && order.status === "paid" && unlocksOf(order.plan, order.addons).includes(f), [order]);
  return { order, unlocks, remember, setEdits };
}
