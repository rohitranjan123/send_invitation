"use client";

import { useEffect, useState } from "react";
import type { AddonId, PlanId } from "@/lib/commerce/config";
import { inr } from "@/lib/commerce/config";
import { lowestPrice, shownPrice } from "@/lib/commerce/prices";
import { saleEndsLabel } from "@/lib/commerce/sales";
import { useSettingsReady } from "@/lib/settings/client";

/** The current time, after mount (so server and browser markup match), refreshed every minute. */
export function useClock(everyMs = 60_000) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the clock only exists in the browser
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), everyMs);
    return () => clearInterval(t);
  }, [everyMs]);
  return now;
}

/**
 * A design's price as customers pay it now: during a real sale, the regular
 * price struck through, the sale price, and when the sale ends.
 */
export function PriceTag({
  templateId,
  item,
  size = "sm",
  tone = "light",
  showEnds = false,
}: {
  templateId: string;
  item: PlanId | AddonId;
  size?: "sm" | "lg";
  tone?: "light" | "dark";
  showEnds?: boolean;
}) {
  const now = useClock();
  useSettingsReady();
  if (now === null) return <span className="inline-block h-[1em] w-12 animate-pulse rounded bg-current/10 align-middle" aria-hidden />;
  const p = shownPrice(templateId, item, now);
  const big = size === "lg" ? "text-lg font-semibold" : "font-medium";
  if (!p.sale) return <span className={`tabular-nums ${big}`}>{inr(p.regular)}</span>;
  const pct = Math.round(p.sale.pct * 100);
  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-1.5">
      <span className={`tabular-nums ${big}`}>{inr(p.now)}</span>
      <s className={`text-[0.85em] tabular-nums ${tone === "dark" ? "text-white/60" : "text-stone-500"}`} aria-label={`regular price ${inr(p.regular)}`}>
        {inr(p.regular)}
      </s>
      <span className={`rounded px-1 text-[0.75em] font-semibold ${tone === "dark" ? "bg-amber-300 text-stone-900" : "bg-emerald-100 text-emerald-800"}`}>{pct}% off</span>
      {showEnds && <span className={`text-[0.75em] ${tone === "dark" ? "text-white/70" : "text-stone-500"}`}>{p.sale.name}, ends {saleEndsLabel(p.sale)}</span>}
    </span>
  );
}

/** "₹349": the lowest price paid right now across designs (sales included). */
export function FromPrice({ item, templateIds }: { item: PlanId; templateIds: string[] }) {
  const now = useClock();
  useSettingsReady();
  if (now === null) return <span className="inline-block h-[1em] w-10 animate-pulse rounded bg-current/10 align-middle" aria-hidden />;
  return <span className="tabular-nums">{inr(lowestPrice(item, templateIds, now))}</span>;
}
