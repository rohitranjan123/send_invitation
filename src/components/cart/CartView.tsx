"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, CheckCircle2, Loader2, Lock, ShoppingBag, Trash2 } from "lucide-react";
import { SignInForm } from "@/components/auth/SignInForm";
import { MockPaySheet } from "@/components/commerce/MockPaySheet";
import { rememberOrderId } from "@/components/commerce/useOrder";
import { cart, useCart, type CartLine } from "@/lib/cart/client";
import type { CatalogItem } from "@/lib/catalog/shared";
import { fetchJsonOnce, forgetJson } from "@/lib/client/fetch-once";
import { ADDONS, inr, PLANS, type PlanId } from "@/lib/commerce/config";
import type { CartQuote } from "@/lib/commerce/quote";
import { readAttribution, storedCredit, storedRef } from "@/lib/commerce/refClient";
import { saleEndsLabel } from "@/lib/commerce/sales";
import { anonId } from "@/lib/growth/client";
import { FEATURES } from "@/lib/settings/live";

type Paid = { id: string; templateId: string; plan: PlanId };

const plansFor = (item: CatalogItem | undefined): PlanId[] =>
  item ? [...item.formats.filter((f) => f !== "website" || FEATURES.websiteInvites), ...(item.formats.includes("video") ? (["eventPack"] as const) : [])] : [];

/** The cart: every design to buy together, one price breakdown, one payment. */
export function CartView() {
  const lines = useCart();
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [codeInput, setCodeInput] = useState("");
  const [code, setCode] = useState<string | null>(null);
  const [q, setQ] = useState<CartQuote | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [askAccount, setAskAccount] = useState(false);
  const [busy, setBusy] = useState(false);
  const [testGroup, setTestGroup] = useState<{ id: string; amount: number } | null>(null);
  const [paid, setPaid] = useState<Paid[] | null>(null);
  // The test payment sheet shows its own success screen first; the orders wait here until it closes.
  const paidOrders = useRef<Paid[] | null>(null);

  useEffect(() => {
    fetch("/api/templates").then((r) => r.json()).then(setCatalog).catch(() => {});
    fetchJsonOnce<{ user: unknown }>("/api/auth/me").then((b) => setSignedIn(!!b?.user));
  }, []);
  const byId = useMemo(() => new Map(catalog.map((c) => [c.id, c])), [catalog]);

  const payload = useMemo(
    () => ({ lines: lines.map(({ key, templateId, plan, addons }) => ({ key, templateId, plan, addons })), code, ref: storedRef(), creditKey: storedCredit(), anonId: typeof window === "undefined" ? null : anonId() }),
    [lines, code],
  );
  useEffect(() => {
    if (!lines.length) return;
    let live = true;
    fetch("/api/cart/quote", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) })
      .then(async (r) => {
        const b = await r.json();
        if (!live) return;
        if (r.ok) {
          setQ(b);
          setError(null);
        } else setError(b.error);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [payload, lines.length, signedIn]);

  const finish = (orders: Paid[]) => {
    for (const o of orders) rememberOrderId(o.templateId, o.id);
    setPaid(orders);
    cart.clear();
  };

  async function checkout() {
    if (!signedIn) return setAskAccount(true);
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/cart/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...payload, attribution: readAttribution() }) });
      const b = await res.json();
      if (!res.ok) throw new Error(b.error ?? "Could not start payment");
      if (b.status === "paid") return finish(b.orders);
      if (b.mode === "test") return setTestGroup({ id: b.groupId, amount: b.amount });
      throw new Error("Online payment opens here once Razorpay keys are added.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Payment failed");
    } finally {
      setBusy(false);
    }
  }

  if (paid) {
    return (
      <section className="mx-auto flex max-w-2xl flex-col items-center gap-5 rounded-3xl bg-white p-8 text-center ring-1 ring-stone-900/5" role="status">
        <CheckCircle2 className="size-12 text-emerald-600" aria-hidden />
        <h1 className="font-display text-4xl">Paid. Your designs are unlocked.</h1>
        <p className="text-stone-600">Open each one to personalise it and download without the watermark. They&apos;re also in My account.</p>
        <ul className="flex w-full flex-col gap-2 text-left">
          {paid.map((o) => {
            const f = o.plan === "eventPack" ? "video" : o.plan;
            return (
              <li key={o.id} className="flex items-center justify-between gap-3 rounded-xl bg-stone-50 p-3">
                <span>
                  <span className="font-medium">{byId.get(o.templateId)?.name ?? o.templateId}</span> <span className="text-sm text-stone-500">· {PLANS[o.plan].name}</span>
                </span>
                <Link href={`/editor/${o.templateId}?format=${f}`} className="inline-flex h-9 items-center gap-1 rounded-full bg-stone-900 px-4 text-sm text-white">
                  Open <ArrowRight className="size-4" aria-hidden />
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    );
  }

  if (!lines.length) {
    return (
      <section className="mx-auto flex max-w-xl flex-col items-center gap-4 rounded-3xl bg-white p-10 text-center ring-1 ring-stone-900/5">
        <ShoppingBag className="size-10 text-stone-400" aria-hidden />
        <h1 className="font-display text-4xl">Your cart is empty</h1>
        <p className="text-stone-600">Add designs from the templates page or a preview, then pay for them together.</p>
        <Link href="/templates" className="inline-flex h-11 items-center gap-2 rounded-full bg-stone-900 px-5 font-medium text-white">
          Browse templates <ArrowRight className="size-4" aria-hidden />
        </Link>
      </section>
    );
  }

  const quoteLine = (key: string) => q?.lines.find((l) => l.key === key);
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
      <section aria-labelledby="cart-title" className="flex flex-col gap-3">
        <h1 id="cart-title" className="font-display text-4xl">
          Your cart <span className="text-2xl text-stone-500">({lines.length})</span>
        </h1>
        <ul className="flex flex-col gap-3">
          {lines.map((l: CartLine) => {
            const item = byId.get(l.templateId);
            const ql = quoteLine(l.key);
            return (
              <li key={l.key} className="flex gap-4 rounded-2xl bg-white p-3 ring-1 ring-stone-900/5">
                {/* eslint-disable-next-line @next/next/no-img-element -- poster */}
                <img src={`/thumbs/${l.templateId}.webp`} alt="" className="h-32 w-24 shrink-0 rounded-lg bg-stone-100 object-cover object-top" />
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <Link href={`/templates/${l.templateId}`} className="font-display text-2xl hover:underline">
                      {item?.name ?? l.name}
                    </Link>
                    <button onClick={() => cart.remove(l.key)} aria-label={`Remove ${l.name}`} className="flex size-9 items-center justify-center rounded-full text-stone-500 hover:bg-red-50 hover:text-red-700">
                      <Trash2 className="size-4" aria-hidden />
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-sm">
                    <label className="flex items-center gap-2">
                      <span className="sr-only">Format</span>
                      <select value={l.plan} onChange={(e) => cart.update(l.key, { plan: e.target.value as PlanId })} className="h-9 rounded-lg bg-stone-50 px-2 ring-1 ring-stone-900/10">
                        {plansFor(item).map((p) => (
                          <option key={p} value={p}>
                            {PLANS[p].name}
                          </option>
                        ))}
                      </select>
                    </label>
                    {FEATURES.mapQr && l.plan !== "eventPack" && (
                      <label className="flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={l.addons.includes("mapQr")}
                          onChange={(e) => cart.update(l.key, { addons: e.target.checked ? ["mapQr"] : [] })}
                          className="size-4 accent-[#7a1230]"
                        />
                        + {ADDONS.mapQr.name}
                      </label>
                    )}
                  </div>
                  {ql && (
                    <p className="text-sm">
                      <span className="font-medium tabular-nums">{inr(ql.subtotal)}</span>
                      {ql.sale && (
                        <>
                          {" "}
                          <s className="text-stone-500 tabular-nums">{inr(ql.regular)}</s>{" "}
                          <span className="rounded bg-emerald-100 px-1 text-xs font-semibold text-emerald-800">{Math.round(ql.sale.pct * 100)}% off</span>
                        </>
                      )}
                    </p>
                  )}
                  <Link href={`/editor/${l.templateId}?format=${l.plan === "eventPack" ? "video" : l.plan}`} className="text-sm text-[#7a1230] underline-offset-4 hover:underline">
                    Personalise it now (optional)
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <aside aria-label="Order summary" className="flex h-fit flex-col gap-4 rounded-3xl bg-white p-5 ring-1 ring-stone-900/5 lg:sticky lg:top-24">
        {(FEATURES.coupons || FEATURES.referrals) && (
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              setCode(codeInput.trim() ? codeInput.trim().toUpperCase() : null);
            }}
          >
            <label htmlFor="cart-code" className="sr-only">
              Coupon or referral code
            </label>
            <input id="cart-code" value={codeInput} onChange={(e) => setCodeInput(e.target.value.toUpperCase())} placeholder="Coupon or referral code" className="h-10 flex-1 rounded-lg bg-stone-50 px-3 text-sm uppercase ring-1 ring-stone-300 placeholder:normal-case" />
            <button className="h-10 rounded-lg px-3 text-sm ring-1 ring-stone-300">Apply</button>
          </form>
        )}
        {code && q?.codeError && <p className="-mt-2 text-xs text-destructive">{q.codeError}</p>}
        {q && (
          <dl className="flex flex-col gap-1.5 text-sm" aria-live="polite">
            <div className="flex justify-between">
              <dt>Price</dt>
              <dd className={`tabular-nums ${q.subtotal < q.regular ? "text-stone-500 line-through" : ""}`}>{inr(q.regular)}</dd>
            </div>
            {q.subtotal < q.regular && (
              <div className="flex justify-between text-emerald-800">
                <dt>Sale savings{q.lines[0]?.sale ? ` (ends ${saleEndsLabel({ ...q.lines[0].sale, id: "", starts: 0 })})` : ""}</dt>
                <dd className="tabular-nums">−{inr(q.regular - q.subtotal)}</dd>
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
            <div className="flex justify-between border-t border-stone-200 pt-2 text-lg font-semibold">
              <dt>You pay</dt>
              <dd className="tabular-nums">{inr(q.total)}</dd>
            </div>
            <p className="text-right text-xs text-stone-500">GST included</p>
          </dl>
        )}
        {askAccount && !signedIn ? (
          <div className="flex flex-col gap-2 rounded-2xl bg-stone-50 p-4">
            <p className="font-medium">One quick step: save these to your account</p>
            <SignInForm
              submitLabel={q ? `Continue to pay ${inr(q.total)}` : "Continue"}
              onDone={() => {
                forgetJson("/api/auth/me");
                setSignedIn(true);
                setAskAccount(false);
              }}
            />
          </div>
        ) : testGroup ? (
          <MockPaySheet
            amount={testGroup.amount}
            description={`${lines.length} design${lines.length === 1 ? "" : "s"}`}
            onSuccess={async () => {
              const res = await fetch("/api/cart/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ groupId: testGroup.id, test: true }) });
              const b = await res.json();
              if (!res.ok) throw new Error(b.error ?? "Payment could not be confirmed");
              paidOrders.current = b.orders;
            }}
            onClose={() => {
              const orders = paidOrders.current;
              setTestGroup(null);
              if (orders) finish(orders);
            }}
          />
        ) : (
          <button onClick={checkout} disabled={busy || !q} className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-gradient-to-br from-[#9b2335] to-[#6b1020] font-medium text-amber-50 hover:brightness-110 disabled:opacity-60">
            {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Lock className="size-4" aria-hidden />}
            {q ? (signedIn === false ? `Continue to pay ${inr(q.total)}` : `Pay ${inr(q.total)} with UPI or card`) : "Working out your price…"}
          </button>
        )}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <p className="text-center text-[11px] text-stone-500">
          By paying you agree to our <a href="/terms" className="underline">Terms</a> and <a href="/refunds" className="underline">Refund policy</a>. Digital purchases are final; each design includes changes after purchase.
        </p>
      </aside>
    </div>
  );
}
