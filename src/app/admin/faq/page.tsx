"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { Card, Page, SaveBar, TextField, Toggle, useSettingsSection } from "@/components/admin/kit";

/** Edit the questions and answers on the FAQ page and the home page. */
export default function FaqAdmin() {
  const { draft, setDraft, save, reset, state } = useSettingsSection("faq");
  if (!draft) return <Page title="FAQ">{null}</Page>;
  const move = <T,>(list: T[], i: number, d: number) => {
    const next = [...list];
    const [x] = next.splice(i, 1);
    next.splice(Math.max(0, Math.min(next.length, i + d)), 0, x);
    return next;
  };
  return (
    <Page
      title="FAQ"
      intro="Answers can use {tokens} that fill in from your settings: {freeEdits} {mapQrPrice} {maxSale} {welcomePct} {welcomeHours} {friendDiscount} {referrerCredit} {dfyPrice} {dfyDays} {dfyRevisions} {phone} {email} {whatsappHours} {callHours}. Ticked questions also show on the home page."
    >
      {draft.map((g, gi) => (
        <Card key={gi}>
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <TextField label="Topic" value={g.title} onChange={(v) => setDraft(draft.map((x, j) => (j === gi ? { ...x, title: v } : x)))} />
            </div>
            <button aria-label="Move topic up" onClick={() => setDraft(move(draft, gi, -1))} className="flex size-10 items-center justify-center rounded-lg hover:bg-stone-100">
              <ArrowUp className="size-4" aria-hidden />
            </button>
            <button aria-label="Move topic down" onClick={() => setDraft(move(draft, gi, 1))} className="flex size-10 items-center justify-center rounded-lg hover:bg-stone-100">
              <ArrowDown className="size-4" aria-hidden />
            </button>
            <button aria-label="Delete topic" onClick={() => confirm(`Delete "${g.title}" and its questions?`) && setDraft(draft.filter((_, j) => j !== gi))} className="flex size-10 items-center justify-center rounded-lg text-red-700 hover:bg-red-50">
              <Trash2 className="size-4" aria-hidden />
            </button>
          </div>
          {g.items.map((f, fi) => {
            const setItem = (patch: Partial<typeof f>) => setDraft(draft.map((x, j) => (j === gi ? { ...x, items: x.items.map((y, k) => (k === fi ? { ...y, ...patch } : y)) } : x)));
            return (
              <div key={fi} className="flex flex-col gap-2 rounded-xl bg-stone-50 p-3">
                <TextField label="Question" value={f.q} onChange={(v) => setItem({ q: v })} />
                <TextField label="Answer" multiline value={f.a} onChange={(v) => setItem({ a: v })} />
                <div className="flex flex-wrap items-center gap-3">
                  <Toggle label="Show on the home page" checked={!!f.top} onChange={(v) => setItem({ top: v || undefined })} />
                  <button onClick={() => setDraft(draft.map((x, j) => (j === gi ? { ...x, items: move(x.items, fi, -1) } : x)))} className="text-sm text-stone-600 hover:underline">
                    Move up
                  </button>
                  <button onClick={() => setDraft(draft.map((x, j) => (j === gi ? { ...x, items: x.items.filter((_, k) => k !== fi) } : x)))} className="text-sm text-red-700 hover:underline">
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
          <button
            onClick={() => setDraft(draft.map((x, j) => (j === gi ? { ...x, items: [...x.items, { q: "New question", a: "" }] } : x)))}
            className="inline-flex items-center gap-1.5 self-start rounded-full px-3 py-1.5 text-sm text-[#7a1230] ring-1 ring-[#7a1230]/30 hover:bg-white"
          >
            <Plus className="size-4" aria-hidden /> Add a question
          </button>
        </Card>
      ))}
      <button onClick={() => setDraft([...draft, { id: `topic-${Date.now()}`, title: "New topic", items: [] }])} className="inline-flex items-center gap-1.5 self-start rounded-full bg-white px-4 py-2 text-sm ring-1 ring-stone-900/10">
        <Plus className="size-4" aria-hidden /> Add a topic
      </button>
      <SaveBar onSave={save} onReset={reset} state={state} />
    </Page>
  );
}
