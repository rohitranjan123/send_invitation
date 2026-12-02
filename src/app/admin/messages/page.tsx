"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, MessageCircle } from "lucide-react";
import { api, Page, when } from "@/components/admin/kit";

type Msg = { id: string; name: string; phone: string; email: string; topic: string; message: string; orderRef: string; at: number; status: "new" | "answered" };

/** Contact form messages: reply on WhatsApp or email, then mark answered. */
export default function MessagesAdmin() {
  const [rows, setRows] = useState<Msg[] | null>(null);
  const load = useCallback(() => api<Msg[]>("/api/admin/messages").then(setRows), []);
  useEffect(() => {
    load().catch(() => {});
  }, [load]);
  const mark = async (id: string, status: Msg["status"]) => {
    await api("/api/admin/messages", { method: "PATCH", json: { id, status } });
    load();
  };
  return (
    <Page title="Messages" intro={rows ? `${rows.filter((m) => m.status === "new").length} new` : undefined}>
      <ul className="flex flex-col gap-3">
        {rows?.map((m) => (
          <li key={m.id} className={`flex flex-col gap-2 rounded-2xl bg-white p-4 ring-1 ${m.status === "new" ? "ring-[#9b2335]/30" : "ring-stone-900/5 opacity-70"}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-medium">
                {m.name} <span className="text-sm font-normal text-stone-500">· {m.topic} · ref {m.id}</span>
              </p>
              <span className="text-xs text-stone-500">{when(m.at)}</span>
            </div>
            <p className="whitespace-pre-wrap text-stone-800">{m.message}</p>
            <p className="text-sm text-stone-600">
              {m.phone && `+${m.phone.replace(/\D/g, "")}`} {m.email} {m.orderRef && `· order ${m.orderRef}`}
            </p>
            <div className="flex flex-wrap gap-2">
              {m.phone && (
                <a href={`https://wa.me/${m.phone.replace(/\D/g, "").replace(/^(\d{10})$/, "91$1")}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#25d366] px-3 text-sm text-white">
                  <MessageCircle className="size-4" aria-hidden /> Reply on WhatsApp
                </a>
              )}
              {m.email && (
                <a href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: your message (${m.id})`)}`} className="inline-flex h-9 items-center rounded-full px-3 text-sm ring-1 ring-stone-900/15">
                  Reply by email
                </a>
              )}
              <button onClick={() => mark(m.id, m.status === "new" ? "answered" : "new")} className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm ring-1 ring-stone-900/15">
                <Check className="size-4" aria-hidden /> {m.status === "new" ? "Mark answered" : "Mark as new"}
              </button>
            </div>
          </li>
        ))}
        {rows && !rows.length && <li className="text-stone-500">No messages yet.</li>}
      </ul>
    </Page>
  );
}
