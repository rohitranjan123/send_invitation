"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { api, Card, NumberField, Page, PercentField, SaveBar, TextField, useSettingsSection } from "@/components/admin/kit";

type Row = { id: string; name: string; formats: string[] };
const ITEMS = ["video", "pdf", "website", "eventPack"] as const;

/** Default prices, add-on prices, each design's own prices, and the automatic sales. */
export default function PricingPage() {
  const { draft, setDraft, save, reset, state } = useSettingsSection("commerce");
  const [templates, setTemplates] = useState<Row[]>([]);
  useEffect(() => {
    api<Row[]>("/api/admin/templates").then(setTemplates).catch(() => {});
  }, []);
  if (!draft) return <Page title="Prices and sales">{null}</Page>;
  const tp = draft.templatePrices;
  const setTp = (id: string, k: string, v: number | undefined) => setDraft({ ...draft, templatePrices: { ...tp, [id]: { ...(tp[id] ?? {}), [k]: v } } });
  const s = draft.sales;
  return (
    <Page title="Prices and sales" intro="Prices include GST. A design's own price wins over the default. Sales take a share off for a real, limited time (never more than 30%).">
      <Card title="Default prices (used when a design has no price of its own)">
        <div className="grid gap-4 sm:grid-cols-4">
          {ITEMS.map((k) => (
            <NumberField key={k} label={k === "eventPack" ? "Event pack" : k === "pdf" ? "PDF card" : k[0].toUpperCase() + k.slice(1)} value={draft.planPrices[k]} suffix="₹" onChange={(v) => setDraft({ ...draft, planPrices: { ...draft.planPrices, [k]: v } })} />
          ))}
          <NumberField label="Map QR add-on" value={draft.addonPrices.mapQr} suffix="₹" onChange={(v) => setDraft({ ...draft, addonPrices: { ...draft.addonPrices, mapQr: v } })} />
          <NumberField label="Matching PDF add-on" value={draft.addonPrices.matchingPdf} suffix="₹" onChange={(v) => setDraft({ ...draft, addonPrices: { ...draft.addonPrices, matchingPdf: v } })} />
        </div>
      </Card>

      <Card title="Each design's prices">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="text-left text-stone-500">
              <tr>
                <th className="py-1 font-normal">Design</th>
                {ITEMS.map((k) => (
                  <th key={k} className="py-1 font-normal">
                    {k === "eventPack" ? "Event pack" : k === "pdf" ? "PDF" : k[0].toUpperCase() + k.slice(1)}
                  </th>
                ))}
                <th className="py-1 font-normal">Map QR</th>
              </tr>
            </thead>
            <tbody>
              {templates.map((t) => (
                <tr key={t.id} className="border-t border-stone-100">
                  <td className="py-1.5 pr-2">{t.name}</td>
                  {[...ITEMS, "mapQr" as const].map((k) => {
                    const applies = k === "mapQr" || (k === "eventPack" ? t.formats.includes("video") : t.formats.includes(k));
                    return (
                      <td key={k} className="py-1.5 pr-2">
                        {applies ? (
                          <input
                            aria-label={`${t.name} ${k} price`}
                            type="number"
                            min={0}
                            placeholder={String(k === "mapQr" ? draft.addonPrices.mapQr : draft.planPrices[k])}
                            value={tp[t.id]?.[k] ?? ""}
                            onChange={(e) => setTp(t.id, k, e.target.value === "" ? undefined : Number(e.target.value))}
                            className="h-9 w-24 rounded-lg bg-stone-50 px-2 ring-1 ring-stone-900/10 outline-none focus:ring-2 focus:ring-[#b8860b]"
                          />
                        ) : (
                          <span className="text-stone-300">–</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-stone-500">Empty boxes use the default price shown in grey.</p>
      </Card>

      <Card title="Automatic sales">
        <div className="grid gap-4 sm:grid-cols-4">
          <TextField label="Weekend sale name" value={s.weekendName} onChange={(v) => setDraft({ ...draft, sales: { ...s, weekendName: v } })} />
          <PercentField label="Weekend discount (Sat–Sun)" value={s.weekendPct} onChange={(v) => setDraft({ ...draft, sales: { ...s, weekendPct: v } })} help="0 turns it off" />
          <TextField label="Weekly sale name" value={s.dotwName} onChange={(v) => setDraft({ ...draft, sales: { ...s, dotwName: v } })} />
          <PercentField label="Design of the week discount" value={s.dotwPct} onChange={(v) => setDraft({ ...draft, sales: { ...s, dotwPct: v } })} help="One design each week, in the order below" />
        </div>
        <TextField
          label="Design of the week order (ids)"
          multiline
          value={s.rotation.join(", ")}
          onChange={(v) => setDraft({ ...draft, sales: { ...s, rotation: v.split(/[\s,]+/).filter(Boolean) } })}
          help={`Available: ${templates.map((t) => t.id).join(", ")}`}
        />
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium text-stone-700">Seasonal sales</p>
          {s.seasonal.map((x, i) => {
            const set = (patch: Partial<typeof x>) => setDraft({ ...draft, sales: { ...s, seasonal: s.seasonal.map((y, j) => (j === i ? { ...y, ...patch } : y)) } });
            return (
              <div key={i} className="grid items-end gap-2 rounded-xl bg-stone-50 p-3 sm:grid-cols-[1.5fr_1fr_1fr_0.8fr_auto]">
                <TextField label="Name" value={x.name} onChange={(v) => set({ name: v, id: x.id || v.toLowerCase().replace(/[^a-z0-9]+/g, "-") })} />
                <label className="flex flex-col gap-1 text-sm">
                  <span className="font-medium text-stone-700">From</span>
                  <input type="date" value={x.from} onChange={(e) => set({ from: e.target.value })} className="h-10 rounded-lg bg-white px-2 ring-1 ring-stone-900/10" />
                </label>
                <label className="flex flex-col gap-1 text-sm">
                  <span className="font-medium text-stone-700">To (last day)</span>
                  <input type="date" value={x.to} onChange={(e) => set({ to: e.target.value })} className="h-10 rounded-lg bg-white px-2 ring-1 ring-stone-900/10" />
                </label>
                <PercentField label="Discount" value={x.pct} onChange={(v) => set({ pct: v })} />
                <button aria-label={`Remove ${x.name}`} onClick={() => setDraft({ ...draft, sales: { ...s, seasonal: s.seasonal.filter((_, j) => j !== i) } })} className="flex size-10 items-center justify-center rounded-lg text-stone-500 hover:bg-red-50 hover:text-red-700">
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </div>
            );
          })}
          <button
            onClick={() => setDraft({ ...draft, sales: { ...s, seasonal: [...s.seasonal, { id: `sale-${Date.now()}`, name: "New sale", from: new Date().toISOString().slice(0, 10), to: new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10), pct: 0.1 }] } })}
            className="inline-flex items-center gap-1.5 self-start rounded-full px-3 py-1.5 text-sm text-[#7a1230] ring-1 ring-[#7a1230]/30 hover:bg-white"
          >
            <Plus className="size-4" aria-hidden /> Add a seasonal sale
          </button>
        </div>
      </Card>
      <SaveBar onSave={save} onReset={reset} state={state} />
    </Page>
  );
}
