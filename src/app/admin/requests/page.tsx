"use client";

import { useEffect, useState } from "react";
import { MessageCircle } from "lucide-react";
import type { RequestStatus, ServiceRequest } from "@/lib/service/requests";
import { LANGUAGES, type LanguageCode } from "@/remotion/i18n";
import { OCCASIONS, type OccasionId } from "@/remotion/occasions";

const STATUS: Record<RequestStatus, { label: string; cls: string }> = {
  new: { label: "New", cls: "bg-amber-100 text-amber-900" },
  contacted: { label: "Contacted", cls: "bg-sky-100 text-sky-900" },
  in_progress: { label: "In progress", cls: "bg-violet-100 text-violet-900" },
  delivered: { label: "Delivered", cls: "bg-emerald-100 text-emerald-800" },
  cancelled: { label: "Cancelled", cls: "bg-stone-100 text-stone-500" },
};
const when = (t: number) => new Date(t).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

/** Made-for-you requests. Local tool: add a login before launch. */
export default function RequestsAdmin() {
  const [rows, setRows] = useState<ServiceRequest[] | null>(null);
  useEffect(() => {
    const load = () => fetch("/api/admin/requests").then((r) => r.json()).then(setRows);
    load();
    const t = setInterval(load, 20_000);
    return () => clearInterval(t);
  }, []);

  const patch = async (id: string, body: Partial<Pick<ServiceRequest, "status" | "note">>) => {
    const res = await fetch("/api/admin/requests", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, ...body }) });
    if (res.ok) {
      const r = await res.json();
      setRows((all) => all?.map((x) => (x.id === id ? r : x)) ?? null);
    }
  };

  if (!rows) return <p className="p-8 text-stone-500">Loading…</p>;
  const open = rows.filter((r) => r.status !== "delivered" && r.status !== "cancelled").length;

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-6 p-6 text-stone-900">
      <header>
        <h1 className="text-2xl font-semibold">Made-for-you requests</h1>
        <p className="text-sm text-stone-500">
          {open} open · {rows.length} total · refreshes every 20 seconds
        </p>
      </header>
      {rows.length === 0 ? (
        <p className="rounded-2xl bg-white p-6 text-sm text-stone-500 ring-1 ring-stone-200">No requests yet. They come from /done-for-you.</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {rows.map((r) => (
            <li key={r.id} className="flex flex-col gap-3 rounded-2xl bg-white p-5 ring-1 ring-stone-200">
              <div className="flex flex-wrap items-start gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">
                    {r.name} · {OCCASIONS[r.occasion as OccasionId]?.label ?? r.occasion}
                    {r.names && <span className="text-stone-500"> · {r.names}</span>}
                  </p>
                  <p className="text-xs text-stone-500">
                    {when(r.createdAt)} · {r.format === "both" ? "video + PDF" : r.format} · {LANGUAGES[r.language as LanguageCode]?.name ?? r.language}
                    {r.eventDate && ` · event ${r.eventDate}`}
                    {r.templateId && ` · liked ${r.templateId}`}
                  </p>
                </div>
                <select
                  value={r.status}
                  onChange={(e) => patch(r.id, { status: e.target.value as RequestStatus })}
                  aria-label={`Status for ${r.name}`}
                  className={`rounded-full px-3 py-1 text-xs font-medium ${STATUS[r.status].cls}`}
                >
                  {Object.entries(STATUS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>
              {r.details && <p className="text-sm whitespace-pre-wrap text-stone-700">{r.details}</p>}
              {r.photos.length > 0 && (
                <div className="flex gap-2">
                  {r.photos.map((p) => (
                    <a key={p} href={p} target="_blank" rel="noopener noreferrer">
                      {/* eslint-disable-next-line @next/next/no-img-element -- customer photo */}
                      <img src={p} alt="" className="size-16 rounded-lg object-cover ring-1 ring-stone-200" />
                    </a>
                  ))}
                </div>
              )}
              <div className="flex flex-wrap items-center gap-3 text-sm">
                {r.phone && (
                  <a
                    href={`https://wa.me/${r.phone}?text=${encodeURIComponent(`Hi ${r.name}, thanks for your request for a ${(OCCASIONS[r.occasion as OccasionId]?.label ?? r.occasion).toLowerCase()} invitation. A few quick questions before we start:`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#25d366] px-3 text-xs font-medium text-white"
                  >
                    <MessageCircle className="size-3.5" aria-hidden /> +{r.phone}
                  </a>
                )}
                {r.email && <a href={`mailto:${r.email}`} className="text-stone-700 underline underline-offset-4">{r.email}</a>}
              </div>
              <textarea
                defaultValue={r.note}
                onBlur={(e) => e.target.value !== r.note && patch(r.id, { note: e.target.value })}
                placeholder="Internal notes (saved when you click away)"
                aria-label={`Notes for ${r.name}`}
                rows={2}
                className="rounded-lg bg-stone-50 p-2 text-sm ring-1 ring-stone-200"
              />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
