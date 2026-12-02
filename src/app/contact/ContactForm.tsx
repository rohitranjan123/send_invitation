"use client";

import { useState } from "react";
import { Check, Loader2, Send } from "lucide-react";

const TOPICS = [
  ["design", "Help choosing a design"],
  ["order", "An order or download"],
  ["payment", "Payment or refund"],
  ["custom", "Made-for-you invitation"],
  ["partnership", "Business or partnership"],
  ["other", "Something else"],
] as const;

const FIELD = "h-12 rounded-xl bg-stone-50 px-4 text-base ring-1 ring-stone-900/10 outline-none focus:bg-white focus:ring-2 focus:ring-[#b8860b]";

/** Contact form: saved for the team; we reply on WhatsApp or email. */
export function ContactForm() {
  const [form, setForm] = useState({ name: "", phone: "", email: "", topic: "design", orderRef: "", message: "", website: "" });
  const [state, setState] = useState<{ busy?: boolean; id?: string; error?: string }>({});
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  if (state.id) {
    return (
      <div role="status" className="flex flex-col items-center gap-3 rounded-3xl bg-white p-10 text-center ring-1 ring-stone-900/5">
        <span className="flex size-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-800">
          <Check className="size-7" aria-hidden />
        </span>
        <p className="font-display text-3xl">Thank you, {form.name.split(" ")[0]}!</p>
        <p className="text-stone-600">
          We got your message (reference <span className="font-mono font-medium">{state.id}</span>) and will reply on {form.phone ? "WhatsApp" : "email"} soon.
        </p>
      </div>
    );
  }

  return (
    <form
      className="flex flex-col gap-4 rounded-3xl bg-white p-6 ring-1 ring-stone-900/5 sm:p-8"
      onSubmit={async (e) => {
        e.preventDefault();
        setState({ busy: true });
        const res = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
        const b = await res.json().catch(() => ({}));
        setState(res.ok ? { id: b.id } : { error: b.error ?? "Couldn't send. Please try WhatsApp." });
      }}
    >
      <input type="text" name="website" value={form.website} onChange={set("website")} tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 text-sm font-medium text-stone-700">
          Your name
          <input id="ct-name" required value={form.name} onChange={set("name")} maxLength={80} autoComplete="name" className={FIELD} />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium text-stone-700">
          Topic
          <select id="ct-topic" value={form.topic} onChange={set("topic")} className={FIELD}>
            {TOPICS.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium text-stone-700">
          WhatsApp or phone
          <input id="ct-phone" value={form.phone} onChange={set("phone")} inputMode="tel" maxLength={20} autoComplete="tel" className={FIELD} />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium text-stone-700">
          Email
          <input id="ct-email" type="email" value={form.email} onChange={set("email")} maxLength={120} autoComplete="email" className={FIELD} />
        </label>
      </div>
      <p className="-mt-2 text-xs text-stone-500">Add a phone number or an email (or both) so we can reply.</p>
      {(form.topic === "order" || form.topic === "payment") && (
        <label className="flex flex-col gap-1.5 text-sm font-medium text-stone-700">
          Order reference <span className="-mt-1 text-xs font-normal text-stone-500">Optional; it&apos;s on your receipt</span>
          <input id="ct-order" value={form.orderRef} onChange={set("orderRef")} maxLength={40} className={FIELD} />
        </label>
      )}
      <label className="flex flex-col gap-1.5 text-sm font-medium text-stone-700">
        Message
        <textarea id="ct-message" required value={form.message} onChange={set("message")} minLength={5} maxLength={2000} rows={5} className="rounded-xl bg-stone-50 px-4 py-3 text-base ring-1 ring-stone-900/10 outline-none focus:bg-white focus:ring-2 focus:ring-[#b8860b]" />
      </label>
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={state.busy}
        className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-gradient-to-br from-[#9b2335] to-[#6b1020] font-medium text-amber-50 shadow-[0_12px_30px_-12px_rgba(107,16,32,0.7)] hover:brightness-110 disabled:opacity-60"
      >
        {state.busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Send className="size-4" aria-hidden />} Send message
      </button>
      <p className="text-xs text-stone-500">
        We use your details only to reply. See our{" "}
        <a href="/privacy" className="underline underline-offset-2">
          Privacy policy
        </a>
        .
      </p>
    </form>
  );
}
