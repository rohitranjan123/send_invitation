"use client";

import { useState } from "react";
import { Building2, CheckCircle2, CreditCard, Loader2, QrCode, ShieldCheck, Smartphone, Wallet, X, XCircle } from "lucide-react";
import { inr } from "@/lib/commerce/config";

type Method = "upi" | "card" | "netbanking" | "wallet";
const BANKS = ["State Bank of India", "HDFC Bank", "ICICI Bank", "Axis Bank", "Kotak Mahindra Bank", "Punjab National Bank"];
const WALLETS = ["Paytm", "PhonePe", "Amazon Pay", "Mobikwik"];

/**
 * A stand-in for Razorpay's checkout, used until real keys are added. It
 * looks and behaves like a payment sheet (UPI, card, netbanking, wallet,
 * success and failure) so the whole purchase flow can be tried locally.
 * No money moves: success calls the same verify step with a test flag.
 */
export function MockPaySheet({ amount, description, onSuccess, onClose }: { amount: number; description: string; onSuccess: () => Promise<void>; onClose: () => void }) {
  const [method, setMethod] = useState<Method>("upi");
  const [upi, setUpi] = useState("family@okhdfc");
  const [state, setState] = useState<"idle" | "paying" | "success" | "failed">("idle");
  const [error, setError] = useState<string | null>(null);

  async function pay(outcome: "success" | "failed") {
    setState("paying");
    setError(null);
    await new Promise((r) => setTimeout(r, 1200)); // feels like a bank round-trip
    if (outcome === "failed") {
      setState("failed");
      return;
    }
    try {
      await onSuccess();
      setState("success");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't confirm the payment");
      setState("failed");
    }
  }

  const tab = (id: Method, label: string, icon: React.ReactNode) => (
    <button
      type="button"
      role="tab"
      aria-selected={method === id}
      onClick={() => setMethod(id)}
      className={`flex items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm ${method === id ? "bg-white font-medium text-stone-900 shadow-sm ring-1 ring-stone-200" : "text-stone-600 hover:bg-white/60"}`}
    >
      {icon} {label}
    </button>
  );

  return (
    <section aria-label="Payment" className="w-full">
      <div className="w-full overflow-hidden rounded-2xl bg-white shadow-xl ring-1 ring-stone-200">
        <div className="flex items-center gap-3 bg-[#1c2b4a] px-5 py-4 text-white">
          <div className="flex size-9 items-center justify-center rounded-lg bg-white/10 font-display text-lg">IS</div>
          <div className="min-w-0 flex-1">
            <p className="font-medium">Invite Studio</p>
            <p className="truncate text-xs text-white/70">{description}</p>
          </div>
          <p className="text-lg font-semibold tabular-nums">{inr(amount)}</p>
          <button type="button" onClick={onClose} aria-label="Close payment" className="rounded p-1 text-white/70 hover:bg-white/10 hover:text-white" disabled={state === "paying"}>
            <X className="size-5" />
          </button>
        </div>
        <p className="bg-amber-100 px-5 py-1.5 text-center text-xs font-medium text-amber-900">Test mode: no real money moves. Real payments start when Razorpay keys are added.</p>

        {state === "success" ? (
          <div role="status" className="flex flex-col items-center gap-2 p-8 text-center">
            <CheckCircle2 className="size-12 text-emerald-600" aria-hidden />
            <p className="text-lg font-semibold">Payment successful</p>
            <p className="text-sm text-stone-600">{inr(amount)} paid by {method === "upi" ? `UPI (${upi})` : method}. Your download is unlocked.</p>
            <button type="button" onClick={onClose} className="mt-3 h-10 rounded-lg bg-stone-900 px-5 text-sm font-medium text-white">
              Continue
            </button>
          </div>
        ) : state === "failed" ? (
          <div role="alert" className="flex flex-col items-center gap-2 p-8 text-center">
            <XCircle className="size-12 text-red-600" aria-hidden />
            <p className="text-lg font-semibold">Payment failed</p>
            <p className="text-sm text-stone-600">{error ?? "The bank declined it (simulated). Nothing was charged."}</p>
            <button type="button" onClick={() => setState("idle")} className="mt-3 h-10 rounded-lg bg-stone-900 px-5 text-sm font-medium text-white">
              Try again
            </button>
          </div>
        ) : (
          <div className="grid gap-0 sm:grid-cols-[160px_1fr]">
            <div role="tablist" aria-label="Payment method" className="flex gap-1 overflow-x-auto bg-stone-100 p-2 sm:flex-col">
              {tab("upi", "UPI", <Smartphone className="size-4" />)}
              {tab("card", "Card", <CreditCard className="size-4" />)}
              {tab("netbanking", "Netbanking", <Building2 className="size-4" />)}
              {tab("wallet", "Wallet", <Wallet className="size-4" />)}
            </div>
            <div className="flex min-h-64 flex-col gap-3 p-5">
              {method === "upi" && (
                <>
                  <label className="flex flex-col gap-1 text-sm">
                    UPI ID
                    <input value={upi} onChange={(e) => setUpi(e.target.value)} className="h-11 rounded-lg border border-stone-300 px-3" />
                  </label>
                  <div className="flex items-center gap-3 rounded-lg bg-stone-50 p-3 text-xs text-stone-600 ring-1 ring-stone-200">
                    <QrCode className="size-10 text-stone-400" aria-hidden /> Or scan the QR with any UPI app (shown when live)
                  </div>
                </>
              )}
              {method === "card" && (
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <label className="col-span-2 flex flex-col gap-1">
                    Card number
                    <input defaultValue="4111 1111 1111 1111" inputMode="numeric" className="h-11 rounded-lg border border-stone-300 px-3 tabular-nums" />
                  </label>
                  <label className="flex flex-col gap-1">
                    Expiry
                    <input defaultValue="12/30" className="h-11 rounded-lg border border-stone-300 px-3" />
                  </label>
                  <label className="flex flex-col gap-1">
                    CVV
                    <input defaultValue="123" type="password" className="h-11 rounded-lg border border-stone-300 px-3" />
                  </label>
                  <p className="col-span-2 text-xs text-stone-500">Test card details are filled in. Never type a real card here.</p>
                </div>
              )}
              {method === "netbanking" && (
                <div className="grid grid-cols-2 gap-2">
                  {BANKS.map((b) => (
                    <label key={b} className="flex items-center gap-2 rounded-lg p-2 text-sm ring-1 ring-stone-200 has-checked:ring-2 has-checked:ring-[#1c2b4a]">
                      <input type="radio" name="bank" defaultChecked={b === BANKS[0]} /> {b}
                    </label>
                  ))}
                </div>
              )}
              {method === "wallet" && (
                <div className="grid grid-cols-2 gap-2">
                  {WALLETS.map((w) => (
                    <label key={w} className="flex items-center gap-2 rounded-lg p-2 text-sm ring-1 ring-stone-200 has-checked:ring-2 has-checked:ring-[#1c2b4a]">
                      <input type="radio" name="wallet" defaultChecked={w === WALLETS[0]} /> {w}
                    </label>
                  ))}
                </div>
              )}
              <div className="mt-auto flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => pay("success")}
                  disabled={state === "paying"}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-[#1c2b4a] font-medium text-white hover:brightness-110 disabled:opacity-70"
                >
                  {state === "paying" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <ShieldCheck className="size-4" aria-hidden />}
                  {state === "paying" ? "Processing…" : `Pay ${inr(amount)}`}
                </button>
                <button type="button" onClick={() => pay("failed")} disabled={state === "paying"} className="text-xs text-stone-500 underline underline-offset-4 hover:text-stone-800">
                  Simulate a failed payment
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
