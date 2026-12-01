"use client";

import { useEffect, useState } from "react";

type Data = {
  funnel: { name: string; visitors: number }[];
  revenue: number;
  paidOrders: number;
  leads: { id: string; name: string; phone: string; email: string; occasion: string; eventDate: string | null; createdAt: number; convertedAt?: number; unsubscribed?: boolean }[];
  outbox: { id: string; step: string; channel: string; to: string; dueAt: number; status: string }[];
};

const LABELS: Record<string, string> = {
  home_view: "Visited home",
  start_occasion: "Picked an occasion",
  start_details: "Entered names",
  start_previews: "Saw their previews",
  editor_open: "Opened the editor",
  draft_shared: "Shared a draft",
  lead_captured: "Asked for their link",
  checkout_open: "Opened checkout",
  payment_success: "Paid",
  export_done: "Downloaded",
  service_request: "Asked us to make it",
};

const STATUS: Record<string, string> = {
  queued: "bg-stone-100 text-stone-700",
  sent: "bg-emerald-100 text-emerald-800",
  needs_provider: "bg-amber-100 text-amber-900",
  cancelled: "bg-stone-100 text-stone-400",
  failed: "bg-red-100 text-red-800",
};

const when = (t: number) => new Date(t).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

/** Funnel, leads and the message outbox. Local tool: add a login before launch. */
export default function GrowthAdmin() {
  const [data, setData] = useState<Data | null>(null);
  useEffect(() => {
    const load = () => fetch("/api/admin/growth").then((r) => r.json()).then(setData);
    load();
    const t = setInterval(load, 15_000);
    return () => clearInterval(t);
  }, []);
  if (!data) return <p className="p-8 text-stone-500">Loading…</p>;
  const top = Math.max(1, ...data.funnel.map((f) => f.visitors));

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-8 p-6 text-stone-900">
      <header className="flex flex-wrap items-end gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Growth</h1>
          <p className="text-sm text-stone-500">Last 30 days · unique visitors per step · refreshes every 15 seconds</p>
        </div>
        <div className="ml-auto flex gap-3">
          <div className="rounded-xl bg-white px-4 py-3 ring-1 ring-stone-200">
            <p className="text-xs text-stone-500">Revenue (incl. GST)</p>
            <p className="text-xl font-semibold tabular-nums">₹{data.revenue.toLocaleString("en-IN")}</p>
          </div>
          <div className="rounded-xl bg-white px-4 py-3 ring-1 ring-stone-200">
            <p className="text-xs text-stone-500">Paid orders</p>
            <p className="text-xl font-semibold tabular-nums">{data.paidOrders}</p>
          </div>
        </div>
      </header>

      <section aria-labelledby="funnel" className="rounded-2xl bg-white p-5 ring-1 ring-stone-200">
        <h2 id="funnel" className="mb-4 font-medium">
          Funnel
        </h2>
        <ol className="flex flex-col gap-2">
          {data.funnel.map((f, i) => {
            const prev = i > 0 ? data.funnel[i - 1].visitors : 0;
            return (
              <li key={f.name} className="grid grid-cols-[12rem_1fr_6rem] items-center gap-3 text-sm">
                <span>{LABELS[f.name] ?? f.name}</span>
                <span className="h-6 overflow-hidden rounded bg-stone-100">
                  <span className="block h-full rounded bg-gradient-to-r from-[#7a1230] to-[#b8860b]" style={{ width: `${(f.visitors / top) * 100}%` }} />
                </span>
                <span className="text-right tabular-nums">
                  {f.visitors}
                  {i > 0 && prev > 0 && <span className="ml-1 text-xs text-stone-500">({Math.round((f.visitors / prev) * 100)}%)</span>}
                </span>
              </li>
            );
          })}
        </ol>
      </section>

      <section aria-labelledby="leads" className="rounded-2xl bg-white p-5 ring-1 ring-stone-200">
        <h2 id="leads" className="mb-3 font-medium">
          People who asked for their link ({data.leads.length})
        </h2>
        {data.leads.length === 0 ? (
          <p className="text-sm text-stone-500">No one yet. They appear when someone uses “Send me this link” in Share.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-stone-500">
                <tr>
                  <th className="py-2">Name</th>
                  <th>Contact</th>
                  <th>Occasion</th>
                  <th>Event date</th>
                  <th>Asked</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {data.leads.map((l) => (
                  <tr key={l.id} className="border-t border-stone-100">
                    <td className="py-2">{l.name || "—"}</td>
                    <td>{[l.phone && `+${l.phone}`, l.email].filter(Boolean).join(" · ")}</td>
                    <td>{l.occasion}</td>
                    <td>{l.eventDate ?? "—"}</td>
                    <td>{when(l.createdAt)}</td>
                    <td>{l.unsubscribed ? "Unsubscribed" : l.convertedAt ? "Bought" : "Not yet"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section aria-labelledby="outbox" className="rounded-2xl bg-white p-5 ring-1 ring-stone-200">
        <h2 id="outbox" className="font-medium">
          Message outbox
        </h2>
        <p className="mb-3 text-xs text-stone-500">“Needs provider” means the message is ready but no email or WhatsApp sender is connected yet.</p>
        {data.outbox.length === 0 ? (
          <p className="text-sm text-stone-500">Nothing scheduled.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-stone-500">
                <tr>
                  <th className="py-2">Due</th>
                  <th>Message</th>
                  <th>Channel</th>
                  <th>To</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {data.outbox.map((m) => (
                  <tr key={m.id} className="border-t border-stone-100">
                    <td className="py-2 whitespace-nowrap">{when(m.dueAt)}</td>
                    <td>{m.step.replace(/_/g, " ")}</td>
                    <td>{m.channel}</td>
                    <td>{m.to}</td>
                    <td>
                      <span className={`rounded-full px-2 py-0.5 text-xs ${STATUS[m.status] ?? ""}`}>{m.status.replace(/_/g, " ")}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
