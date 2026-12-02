"use client";

import { useEffect, useState } from "react";
import { Gift, X } from "lucide-react";
import { activeSale, saleEndsLabel, type Sale } from "@/lib/commerce/sales";
import { anonId } from "@/lib/growth/client";
import { ROTATION } from "@/lib/commerce/sales";
import { openStart } from "@/components/start/StartModal";
import { CONTENT, FEATURES } from "@/lib/settings/live";
import { useSettingsReady } from "@/lib/settings/client";

const DISMISS = "offer-bar-dismissed";
const two = (n: number) => String(n).padStart(2, "0");

/** Biggest sale running on any design right now (for the fallback line). */
function bestSale(now: number): Sale | null {
  return ROTATION.map((id) => activeSale(id, now)).filter((s): s is Sale => !!s).sort((a, b) => b.pct - a.pct)[0] ?? null;
}

/**
 * The strip above the header. For a new visitor: the first-order offer with
 * a live countdown to its real end (the server remembers the first visit, so
 * reloading never restarts it). Otherwise, the sale that's on, if any.
 */
export function OfferBar() {
  const [welcome, setWelcome] = useState<{ expiresAt: number; pct: number } | null>(null);
  const [now, setNow] = useState<number | null>(null);
  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- dismissal lives in browser storage
      setHidden(sessionStorage.getItem(DISMISS) === "1");
    } catch {
      setHidden(false);
    }
    setNow(Date.now());
    fetch("/api/offers/welcome", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ anonId: anonId() }) })
      .then((r) => (r.ok ? r.json() : null))
      .then((b) => b?.eligible && b.expiresAt && setWelcome({ expiresAt: b.expiresAt, pct: b.pct }))
      .catch(() => {});
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  useSettingsReady();
  if (hidden || now === null || !FEATURES.offerBar) return null;
  const left = welcome && FEATURES.welcomeOffer ? welcome.expiresAt - now : 0;
  const sale = bestSale(now);
  if (left <= 0 && !sale && !CONTENT.announcement) return null;

  let content: React.ReactNode;
  if (left > 0 && welcome) {
    const h = Math.floor(left / 3_600_000);
    const m = Math.floor((left % 3_600_000) / 60_000);
    const s = Math.floor((left % 60_000) / 1000);
    content = (
      <>
        <span>
          <span className="font-semibold">First invite? Extra {Math.round(welcome.pct * 100)}% off</span>
          <span className="hidden md:inline">, applied at checkout.</span> <span className="hidden sm:inline">Ends in</span>
        </span>
        <span className="font-mono font-semibold tabular-nums" role="timer" aria-label={`${h} hours ${m} minutes left`}>
          {two(h)}:{two(m)}:{two(s)}
        </span>
      </>
    );
  } else if (!sale) {
    content = <span className="font-semibold">{CONTENT.announcement}</span>;
  } else {
    content = (
      <span>
        <span className="font-semibold">{sale!.name}</span>: up to {Math.round(sale!.pct * 100)}% off, ends {saleEndsLabel(sale!)}
      </span>
    );
  }

  return (
    <div className="relative bg-gradient-to-r from-[#6b1020] via-[#8f1d33] to-[#6b1020] text-amber-50">
      <button onClick={() => (CONTENT.announcementLink && left <= 0 && !sale ? window.location.assign(CONTENT.announcementLink) : openStart())} className="mx-auto flex min-h-9 max-w-7xl items-center justify-center gap-x-2 truncate px-10 py-1.5 text-center text-xs hover:underline md:min-h-10 md:flex-wrap md:px-12 md:py-2 md:text-sm">
        <Gift className="size-4 shrink-0 text-amber-300" aria-hidden />
        {content}
      </button>
      <button
        onClick={() => {
          setHidden(true);
          try {
            sessionStorage.setItem(DISMISS, "1");
          } catch {
            // ignore
          }
        }}
        aria-label="Hide offer"
        className="absolute top-1/2 right-2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-amber-100 hover:bg-white/10"
      >
        <X className="size-4" aria-hidden />
      </button>
    </div>
  );
}
