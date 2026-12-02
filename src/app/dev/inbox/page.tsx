"use client";

import { useCallback, useEffect, useState } from "react";
import { Mail, MessageCircle, RefreshCw, Smartphone, Trash2 } from "lucide-react";

type Msg = { id: string; channel: "whatsapp" | "sms" | "email"; to: string; kind: string; subject?: string; text: string; at: number };
const ICON = { whatsapp: MessageCircle, sms: Smartphone, email: Mail };
const LABEL = { whatsapp: "WhatsApp", sms: "SMS", email: "Email" };
const time = (t: number) => new Date(t).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

/**
 * Development only: every WhatsApp, SMS and email the app would have sent.
 * Sign-in codes, reminders, receipts and RSVP alerts appear here until real
 * providers are connected.
 */
export default function DevInbox() {
  const [msgs, setMsgs] = useState<Msg[] | null>(null);
  const [filter, setFilter] = useState<"all" | Msg["channel"]>("all");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    fetch("/api/dev/inbox", { cache: "no-store" })
      .then(async (r) => (r.ok ? setMsgs(await r.json()) : setError("The development inbox is off (production mode).")))
      .catch(() => setError("Couldn't reach the API. Is `npm run dev` running?"));
  }, []);
  useEffect(() => {
    load();
    const t = setInterval(load, 3000);
    return () => clearInterval(t);
  }, [load]);

  const shown = (msgs ?? []).filter((m) => filter === "all" || m.channel === filter);

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-5 p-6 text-stone-900">
      <header className="flex flex-wrap items-end gap-3">
        <div className="flex-1">
          <p className="text-xs font-semibold tracking-[0.3em] text-[#9b2335] uppercase">Development</p>
          <h1 className="text-2xl font-semibold">Message inbox</h1>
          <p className="text-sm text-stone-600">Every WhatsApp, SMS and email the app would send. Updates every 3 seconds. Nothing leaves this computer.</p>
        </div>
        <button type="button" onClick={load} className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm ring-1 ring-stone-300 hover:bg-stone-50">
          <RefreshCw className="size-4" aria-hidden /> Refresh
        </button>
        <button
          type="button"
          onClick={async () => {
            await fetch("/api/dev/inbox", { method: "DELETE" });
            load();
          }}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm ring-1 ring-stone-300 hover:bg-stone-50"
        >
          <Trash2 className="size-4" aria-hidden /> Clear
        </button>
      </header>

      <div role="tablist" className="flex gap-1 rounded-xl bg-stone-100 p-1">
        {(["all", "whatsapp", "sms", "email"] as const).map((f) => (
          <button
            key={f}
            role="tab"
            aria-selected={filter === f}
            onClick={() => setFilter(f)}
            className={`flex-1 rounded-lg py-1.5 text-sm ${filter === f ? "bg-white font-medium shadow-sm" : "text-stone-600"}`}
          >
            {f === "all" ? `All (${msgs?.length ?? 0})` : `${LABEL[f]} (${(msgs ?? []).filter((m) => m.channel === f).length})`}
          </button>
        ))}
      </div>

      {error && <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">{error}</p>}
      {msgs && shown.length === 0 && <p className="rounded-xl bg-white p-6 text-center text-sm text-stone-500 ring-1 ring-stone-200">No messages yet. Sign in, buy or reply to an invite and they appear here.</p>}

      <ul className="flex flex-col gap-3">
        {shown.map((m) => {
          const Icon = ICON[m.channel];
          return (
            <li key={m.id} className="rounded-2xl bg-white p-4 ring-1 ring-stone-200">
              <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-stone-500">
                <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium ${m.channel === "whatsapp" ? "bg-emerald-100 text-emerald-800" : m.channel === "sms" ? "bg-sky-100 text-sky-800" : "bg-violet-100 text-violet-800"}`}>
                  <Icon className="size-3.5" aria-hidden /> {LABEL[m.channel]}
                </span>
                <span className="font-medium text-stone-700">{m.kind}</span>
                <span>to {m.to}</span>
                <span className="ml-auto">{time(m.at)}</span>
              </div>
              {m.subject && <p className="mb-1 text-sm font-semibold">{m.subject}</p>}
              <p className={`text-sm whitespace-pre-wrap ${m.channel === "whatsapp" ? "w-fit max-w-full rounded-xl rounded-tl-none bg-[#dcf8c6] px-3 py-2" : ""}`}>{m.text}</p>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
