"use client";

import { useState } from "react";
import { Check, Copy, Gift, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { rememberCredit } from "@/lib/commerce/refClient";

export type ReferralInfo = { code: string; creditKey: string; friends: number; balance: number; friendDiscount: number; referrerCredit: number };

/** The family's referral link and the credit they have earned. */
export function ReferralCard({ r, origin }: { r: ReferralInfo; origin: string }) {
  const link = `${origin}/?start=1&ref=${r.code}&utm_source=referral&utm_medium=share`;
  const [copied, setCopied] = useState(false);
  const text = `We made our invitation with Invite Studio. If you're planning something, you get ₹${r.friendDiscount} off with our link: ${link}`;

  return (
    <section className="flex flex-col gap-4 rounded-3xl bg-gradient-to-br from-[#7a1230] to-[#4f0b1f] p-6 text-amber-50">
      <div className="flex flex-wrap items-start gap-3">
        <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-amber-200">
          <Gift className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-medium">Friends planning something?</h2>
          <p className="my-1 text-sm">
            Your referral code: <span className="rounded bg-white/15 px-2 py-0.5 font-mono font-semibold tracking-wider">{r.code}</span>
          </p>
          <p className="text-sm text-amber-100/80">
            They get ₹{r.friendDiscount} off with your link or code. You get ₹{r.referrerCredit} credit for each friend who buys, to use on a thank-you card, anniversary invite or any design.
          </p>
        </div>
        <div className="rounded-2xl bg-white/10 px-4 py-2 text-right">
          <p className="text-xs text-amber-100/80">Your credit</p>
          <p className="text-2xl font-semibold tabular-nums">₹{r.balance.toLocaleString("en-IN")}</p>
          <p className="text-[11px] text-amber-100/70">
            {r.friends} friend{r.friends === 1 ? "" : "s"} bought
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <a
          href={`https://wa.me/?text=${encodeURIComponent(text)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#25d366] px-3 text-sm font-medium text-white hover:brightness-95"
        >
          <MessageCircle className="size-4" aria-hidden /> Share on WhatsApp
        </a>
        <Button
          size="sm"
          variant="ghost"
          className="h-9 text-amber-50 ring-1 ring-white/30 hover:bg-white/10 hover:text-white"
          onClick={async () => {
            await navigator.clipboard.writeText(link);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
        >
          {copied ? <Check /> : <Copy />} {copied ? "Copied" : "Copy link"}
        </Button>
        {r.balance > 0 && (
          <a
            href={`/?start=1&credit=${r.creditKey}`}
            onClick={() => rememberCredit(r.creditKey)}
            className="inline-flex h-9 items-center rounded-lg bg-white px-3 text-sm font-medium text-stone-900 hover:bg-amber-50"
          >
            Use my credit
          </a>
        )}
      </div>
      <p className="text-[11px] text-amber-100/60">
        Credit has no cash value and doesn&apos;t expire. Your own code doesn&apos;t give you a discount. When signed in, your credit is applied at checkout automatically.
      </p>
    </section>
  );
}
