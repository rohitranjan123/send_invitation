"use client";

import { useEffect, useState } from "react";
import { Check, Loader2, Lock, ShieldCheck, Sparkles, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ADDONS, inr, PLANS, type AddonId, type PlanId } from "@/lib/commerce/config";
import type { Quote } from "@/lib/commerce/quote";
import { saleEndsLabel } from "@/lib/commerce/sales";
import { anonId } from "@/lib/growth/client";
import { PriceTag } from "./PriceTag";
import { FEATURES } from "@/lib/settings/live";
import { readAttribution, storedCredit, storedRef } from "@/lib/commerce/refClient";
import { MockPaySheet } from "./MockPaySheet";
import { SignInForm } from "@/components/auth/SignInForm";
import { fetchJsonOnce, forgetJson } from "@/lib/client/fetch-once";

type Paid = { id: string; templateId: string; plan: PlanId; addons: AddonId[]; status: "paid" };

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void; on: (e: string, cb: (r: unknown) => void) => void };
  }
}

function loadRazorpay(): Promise<boolean> {
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

/**
 * Choose a plan and pay. Prices include GST. The breakdown (sale, code,
 * credit, total) comes from the server, so it is exactly what is charged.
 */
export function CheckoutView({
  templateId,
  format,
  eventCount,
  onPaid,
  onFreePreview,
  draftId,
  formats = ["video", "pdf", "website"],
}: {
  /** What this design comes as (the Event pack is for video designs; PDF cards are separate designs). */
  formats?: ("video" | "pdf" | "website")[];
  templateId: string;
  format: "video" | "pdf" | "website";
  eventCount: number;
  onPaid: (order: Paid) => void;
  onFreePreview: () => void;
  draftId?: string;
}) {
  const options: PlanId[] = [format, ...(formats.includes("video") ? (["eventPack"] as const) : [])];
  const [plan, setPlan] = useState<PlanId>(eventCount > 1 && options.includes("eventPack") ? "eventPack" : options[0]);
  const [pdfBump, setPdfBump] = useState(false);
  const [mapBump, setMapBump] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [testOrder, setTestOrder] = useState<{ id: string; amount: number } | null>(null);
  // Browsing and editing need no account; buying does, so the purchase is never lost.
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [askAccount, setAskAccount] = useState(false);
  useEffect(() => {
    let live = true;
    fetchJsonOnce<{ user: unknown }>("/api/auth/me").then((b) => live && setSignedIn(!!b?.user));
    return () => {
      live = false;
    };
  }, [signedIn]);

  const addons: AddonId[] = [...(pdfBump && plan === "video" && formats.includes("pdf") ? (["matchingPdf"] as const) : []), ...(mapBump && plan !== "eventPack" ? (["mapQr"] as const) : [])];
  const [codes, setCodes] = useState<{ ref: string | null; credit: string | null; anon: string | null }>({ ref: null, credit: null, anon: null });
  const [codeInput, setCodeInput] = useState("");
  const [code, setCode] = useState<string | null>(null);
  const [q, setQ] = useState<Quote | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- codes live in browser storage
    setCodes({ ref: storedRef(), credit: storedCredit(), anon: anonId() });
  }, []);
  const addonKey = addons.join(",");
  useEffect(() => {
    let live = true;
    fetch("/api/checkout/quote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ templateId, plan, addons: addonKey ? addonKey.split(",") : [], code, ref: codes.ref, creditKey: codes.credit, anonId: codes.anon }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((b) => live && b && setQ(b))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [templateId, plan, addonKey, code, codes, signedIn]);
  const total = q?.total ?? null;

  async function confirm(body: Record<string, unknown>): Promise<Paid> {
    const res = await fetch("/api/checkout/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error ?? "Payment could not be confirmed");
    return { id: data.orderId, templateId, plan: data.plan, addons: data.addons, status: "paid" };
  }
  async function verify(body: Record<string, unknown>) {
    onPaid(await confirm(body));
  }
  // Test mode: the paid order waits until the payment sheet is closed, so its success screen shows.
  const [mockPaid, setMockPaid] = useState<Paid | null>(null);

  // After the account step, carry straight on to payment.
  const [payNext, setPayNext] = useState(false);
  useEffect(() => {
    if (!payNext || !signedIn) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-shot hand-off from the account step
    setPayNext(false);
    void pay();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- pay reads the latest state when it runs
  }, [payNext, signedIn]);

  async function pay() {
    if (!signedIn) {
      setAskAccount(true);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ templateId, plan, addons, draftId, ref: codes.ref, creditKey: codes.credit, code, anonId: codes.anon, attribution: readAttribution() }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not start payment");
      if (data.status === "paid") {
        // Covered by credit
        onPaid({ id: data.orderId, templateId, plan: data.plan, addons: data.addons, status: "paid" });
        return;
      }
      if (data.mode === "test") {
        setTestOrder({ id: data.orderId, amount: data.amount });
        setBusy(false);
        return;
      }
      if (!(await loadRazorpay()) || !window.Razorpay) throw new Error("Couldn't load the payment window. Check your connection.");
      const rzp = new window.Razorpay({
        key: data.razorpay.key,
        order_id: data.razorpay.orderId,
        amount: data.razorpay.amountPaise,
        currency: "INR",
        name: "Invite Studio",
        description: PLANS[plan].name,
        theme: { color: "#7a1230" },
        handler: (r: { razorpay_payment_id: string; razorpay_signature: string }) =>
          verify({ orderId: data.orderId, paymentId: r.razorpay_payment_id, signature: r.razorpay_signature }).catch((e) => setError(e.message)),
        modal: { ondismiss: () => setBusy(false) },
      });
      rzp.open();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Payment failed");
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div role="radiogroup" aria-label="Choose a plan" className="grid gap-2 sm:grid-cols-2">
        {options.map((id) => {
          const p = PLANS[id];
          const active = plan === id;
          return (
            <button
              key={id}
              role="radio"
              aria-checked={active}
              onClick={() => setPlan(id)}
              className={`relative flex flex-col gap-1 rounded-xl p-4 text-left ring-1 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b8860b] ${
                active ? "bg-[#7a1230]/5 ring-2 ring-[#7a1230]" : "bg-white ring-stone-200 hover:ring-stone-300"
              }`}
            >
              {p.highlight && eventCount > 1 && (
                <span className="absolute -top-2.5 right-3 rounded-full bg-[#b8860b] px-2 py-0.5 text-[10px] font-semibold text-white">Best for {eventCount} events</span>
              )}
              <span className="flex items-baseline justify-between gap-2">
                <span className="font-medium">{p.name}</span>
                <PriceTag templateId={templateId} item={id} size="lg" />
              </span>
              <span className="text-xs text-stone-500">{p.blurb}</span>
              <ul className="mt-1 flex flex-col gap-0.5">
                {p.features.map((f) => (
                  <li key={f} className="flex items-center gap-1.5 text-xs text-stone-600">
                    <Check className="size-3 text-emerald-700" aria-hidden /> {f}
                  </li>
                ))}
              </ul>
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-2">
        {plan === "video" && formats.includes("pdf") && (
          <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-amber-50 p-3 ring-1 ring-amber-200">
            <input type="checkbox" checked={pdfBump} onChange={(e) => setPdfBump(e.target.checked)} className="mt-1 size-4 accent-[#7a1230]" />
            <span className="text-sm">
              <span className="font-medium">
                Add {ADDONS.matchingPdf.name} for <PriceTag templateId={templateId} item="matchingPdf" />
              </span>
              <span className="block text-xs text-stone-600">{ADDONS.matchingPdf.blurb}</span>
            </span>
          </label>
        )}
        {!FEATURES.mapQr ? null : plan !== "eventPack" ? (
          <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-sky-50 p-3 ring-1 ring-sky-200">
            <input type="checkbox" checked={mapBump} onChange={(e) => setMapBump(e.target.checked)} className="mt-1 size-4 accent-[#7a1230]" />
            <span className="text-sm">
              <span className="font-medium">
                Add {ADDONS.mapQr.name} for <PriceTag templateId={templateId} item="mapQr" />
              </span>
              <span className="block text-xs text-stone-600">{ADDONS.mapQr.blurb}</span>
            </span>
          </label>
        ) : (
          <p className="rounded-xl bg-sky-50 p-3 text-sm text-sky-950 ring-1 ring-sky-200">Map location and QR code are included in the Event pack.</p>
        )}
      </div>

      {(FEATURES.coupons || FEATURES.referrals) && (
      <form
        className="flex items-start gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setCode(codeInput.trim() ? codeInput.trim().toUpperCase() : null);
        }}
      >
        <div className="flex flex-1 flex-col gap-1">
          <label htmlFor="co-code" className="sr-only">
            Coupon or referral code
          </label>
          <input
            id="co-code"
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
            placeholder="Coupon or referral code"
            maxLength={20}
            autoComplete="off"
            className="h-10 rounded-lg bg-white px-3 text-sm uppercase ring-1 ring-stone-300 outline-none placeholder:normal-case focus:ring-2 focus:ring-[#b8860b]"
          />
          {code && q?.codeError && (
            <p role="alert" className="text-xs text-destructive">
              {q.codeError}
            </p>
          )}
          {code && q && !q.codeError && q.discount?.code === code && <p className="text-xs text-emerald-800">Code applied: −{inr(q.discount.amount)}</p>}
        </div>
        <Button type="submit" variant="outline" className="h-10">
          Apply
        </Button>
      </form>
      )}

      {q && (
        <dl className="flex flex-col gap-1 rounded-xl bg-stone-50 p-3 text-sm ring-1 ring-stone-200" aria-live="polite">
          <div className="flex justify-between">
            <dt>Price</dt>
            <dd className={`tabular-nums ${q.sale ? "text-stone-500 line-through" : ""}`}>{inr(q.regular)}</dd>
          </div>
          {q.sale && (
            <div className="flex justify-between text-emerald-800">
              <dt>
                {q.sale.name} ({Math.round(q.sale.pct * 100)}% off, ends {saleEndsLabel({ ...q.sale, id: "", starts: 0 })})
              </dt>
              <dd className="tabular-nums">−{inr(q.sale.amount)}</dd>
            </div>
          )}
          {q.discount && (
            <div className="flex justify-between text-emerald-800">
              <dt>{q.discount.label}</dt>
              <dd className="tabular-nums">−{inr(q.discount.amount)}</dd>
            </div>
          )}
          {q.credit > 0 && (
            <div className="flex justify-between text-emerald-800">
              <dt>Your referral credit</dt>
              <dd className="tabular-nums">−{inr(q.credit)}</dd>
            </div>
          )}
          <div className="flex justify-between border-t border-stone-200 pt-1 text-base font-semibold">
            <dt>You pay</dt>
            <dd className="tabular-nums">{inr(q.total)}</dd>
          </div>
          {q.regular > q.total && <p className="text-right text-xs text-emerald-800">You save {inr(q.regular - q.total)}</p>}
        </dl>
      )}

      {askAccount && !signedIn ? (
        <section aria-labelledby="buy-account" className="flex flex-col gap-3 rounded-2xl bg-stone-50 p-4 ring-1 ring-stone-200">
          <div>
            <h3 id="buy-account" className="font-medium text-stone-900">
              One quick step: save this purchase to your account
            </h3>
            <p className="text-sm text-stone-600">So you can re-download your invite on any phone, any time. Takes about 20 seconds; your design stays as it is.</p>
          </div>
          <SignInForm
            submitLabel={total !== null ? `Continue to pay ${inr(total)}` : "Continue to payment"}
            onDone={() => {
              forgetJson("/api/auth/me");
              setSignedIn(true);
              setAskAccount(false);
              setPayNext(true);
            }}
          />
        </section>
      ) : testOrder ? (
        <MockPaySheet
          amount={testOrder.amount}
          description={[PLANS[plan].name, ...addons.map((a) => ADDONS[a].name)].join(" + ")}
          onSuccess={async () => setMockPaid(await confirm({ orderId: testOrder.id, test: true }))}
          onClose={() => {
            setTestOrder(null);
            setBusy(false);
            if (mockPaid) onPaid(mockPaid);
          }}
        />
      ) : (
        <Button size="lg" className="h-12 bg-gradient-to-br from-[#9b2335] to-[#6b1020] text-base text-amber-50 hover:brightness-110" onClick={pay} disabled={busy}>
          {busy ? <Loader2 className="animate-spin" /> : <Lock />}
          {total === null ? "Working out your price…" : total === 0 ? "Get it with your credit" : signedIn === false ? `Continue to pay ${inr(total)}` : `Pay ${inr(total)} with UPI or card`}
        </Button>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-stone-500">
        <li className="flex items-center gap-1">
          <ShieldCheck className="size-3.5" aria-hidden /> Secure payment
        </li>
        <li className="flex items-center gap-1">
          <Zap className="size-3.5" aria-hidden /> Instant download
        </li>
        <li className="flex items-center gap-1">
          <Sparkles className="size-3.5" aria-hidden /> Price includes GST
        </li>
      </ul>
      <p className="text-center text-[11px] text-stone-500">
        By paying you agree to our{" "}
        <a href="/terms" target="_blank" className="underline underline-offset-2">
          Terms
        </a>{" "}
        and{" "}
        <a href="/refunds" target="_blank" className="underline underline-offset-2">
          Refund policy
        </a>
        . Digital purchases unlock instantly and are not refundable; 3 rounds of changes are included. Please check your preview.
      </p>

      <div className="border-t border-stone-200 pt-3 text-center">
        <button onClick={onFreePreview} className="text-sm text-stone-600 underline-offset-4 hover:text-stone-900 hover:underline">
          Not ready to buy? Download the free preview (with watermark) to share with family
        </button>
      </div>
    </div>
  );
}
