import Link from "next/link";
import { Check } from "lucide-react";
import { DONE_FOR_YOU_PRICE, inr, PLANS } from "@/lib/commerce/config";
import { lowestPrice } from "@/lib/commerce/prices";
import { TEMPLATES } from "@/remotion/templates";

const ORDER = ["pdf", "video", "eventPack"] as const;

/** Simple, honest pricing: GST included, pay only to download. */
export function Pricing() {
  return (
    <section id="pricing" aria-labelledby="pricing-title" className="scroll-mt-20 border-t border-stone-900/5">
      <div className="mx-auto max-w-7xl px-5 py-20">
        <div className="mb-10 flex flex-col items-center gap-2 text-center">
          <p className="text-xs font-semibold tracking-[0.3em] text-[#9b2335] uppercase">Pricing</p>
          <h2 id="pricing-title" className="font-display text-4xl text-stone-900 sm:text-5xl">
            Try free. Pay only to download.
          </h2>
          <p className="max-w-lg text-stone-600">Every design, the full editor and a watermarked preview to share with family cost nothing. Each design shows its own price; all prices include GST.</p>
        </div>
        <ul className="mx-auto grid max-w-5xl gap-5 md:grid-cols-3">
          {ORDER.map((id) => {
            const p = PLANS[id];
            return (
              <li
                key={id}
                className={`relative flex flex-col gap-4 rounded-3xl p-7 ${
                  p.highlight ? "bg-gradient-to-b from-[#7a1230] to-[#4f0b1f] text-amber-50 shadow-[0_30px_60px_-25px_rgba(107,16,32,0.7)]" : "bg-white ring-1 ring-stone-900/10"
                }`}
              >
                {p.highlight && <span className="absolute -top-3 left-7 rounded-full bg-[#e0b050] px-3 py-1 text-xs font-semibold text-stone-900">Best value for multi-day events</span>}
                <div>
                  <h3 className={`font-display text-2xl ${p.highlight ? "text-white" : "text-stone-900"}`}>{p.name}</h3>
                  <p className={`text-sm ${p.highlight ? "text-amber-100/80" : "text-stone-500"}`}>{p.blurb}</p>
                </div>
                <p className="flex items-baseline gap-1.5">
                  <span className={`text-sm ${p.highlight ? "text-amber-100/80" : "text-stone-500"}`}>from</span>
                  <span className="font-display text-5xl">{inr(lowestPrice(id, TEMPLATES.map((t) => t.id)))}</span>
                  <span className={`text-sm ${p.highlight ? "text-amber-100/80" : "text-stone-500"}`}>incl. GST</span>
                </p>
                <ul className="flex flex-col gap-2 text-sm">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className={`mt-0.5 size-4 shrink-0 ${p.highlight ? "text-amber-300" : "text-emerald-700"}`} aria-hidden /> {f}
                    </li>
                  ))}
                </ul>
                <Link
                  href="/start"
                  className={`mt-auto inline-flex h-11 items-center justify-center rounded-full text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b8860b] ${
                    p.highlight ? "bg-white text-stone-900 hover:bg-amber-50" : "bg-stone-900 text-white hover:bg-stone-800"
                  }`}
                >
                  Start free
                </Link>
              </li>
            );
          })}
        </ul>
        <p className="mt-8 text-center text-sm text-stone-600">
          Short on time?{" "}
          <Link href="/done-for-you" className="font-medium text-[#7a1230] underline underline-offset-4">
            We&apos;ll make it for you
          </Link>{" "}
          for {inr(DONE_FOR_YOU_PRICE)}.
        </p>
      </div>
    </section>
  );
}
