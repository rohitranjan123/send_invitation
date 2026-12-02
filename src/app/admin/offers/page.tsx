"use client";

import { Plus, Trash2 } from "lucide-react";
import { Card, NumberField, Page, PercentField, SaveBar, TextField, Toggle, useSettingsSection } from "@/components/admin/kit";

/** Coupons, the first-visit offer, referrals, changes after purchase and the made-for-you service. */
export default function OffersPage() {
  const { draft, setDraft, save, reset, state } = useSettingsSection("commerce");
  if (!draft) return <Page title="Coupons and offers">{null}</Page>;
  const c = draft.coupons;
  return (
    <Page title="Coupons and offers" intro="One code discount applies per order; if a buyer qualifies for several, the biggest wins. Switch whole offers off under Features.">
      <Card title="Coupon codes">
        {c.map((x, i) => {
          const set = (patch: Partial<typeof x>) => setDraft({ ...draft, coupons: c.map((y, j) => (j === i ? { ...y, ...patch } : y)) });
          const isPct = x.pct !== undefined;
          return (
            <div key={i} className="grid gap-3 rounded-xl bg-stone-50 p-3 sm:grid-cols-4">
              <TextField label="Code" value={x.code} onChange={(v) => set({ code: v.toUpperCase().replace(/[^A-Z0-9]/g, "") })} />
              <TextField label="Label (shown at checkout)" value={x.label} onChange={(v) => set({ label: v })} />
              <label className="flex flex-col gap-1 text-sm">
                <span className="font-medium text-stone-700">Type</span>
                <select
                  value={isPct ? "pct" : "flat"}
                  onChange={(e) => (e.target.value === "pct" ? set({ pct: 0.1, flat: undefined }) : set({ flat: 100, pct: undefined, maxOff: undefined }))}
                  className="h-10 rounded-lg bg-white px-2 ring-1 ring-stone-900/10"
                >
                  <option value="pct">Percentage off</option>
                  <option value="flat">Rupees off</option>
                </select>
              </label>
              {isPct ? <PercentField label="Discount" max={90} value={x.pct ?? 0} onChange={(v) => set({ pct: v })} /> : <NumberField label="Discount" suffix="₹" value={x.flat ?? 0} onChange={(v) => set({ flat: v })} />}
              {isPct && <NumberField label="Maximum off" suffix="₹" value={x.maxOff ?? 0} onChange={(v) => set({ maxOff: v || undefined })} help="0 = no cap" />}
              <NumberField label="Minimum order" suffix="₹" value={x.minSpend ?? 0} onChange={(v) => set({ minSpend: v || undefined })} />
              <label className="flex flex-col gap-1 text-sm">
                <span className="font-medium text-stone-700">Valid until (last day)</span>
                <input type="date" value={x.expires} onChange={(e) => set({ expires: e.target.value })} className="h-10 rounded-lg bg-white px-2 ring-1 ring-stone-900/10" />
              </label>
              <NumberField label="Maximum uses" value={x.maxUses ?? 0} onChange={(v) => set({ maxUses: v || undefined })} help="0 = unlimited" />
              <Toggle label="First purchase only" checked={!!x.firstOrderOnly} onChange={(v) => set({ firstOrderOnly: v || undefined })} />
              <button onClick={() => setDraft({ ...draft, coupons: c.filter((_, j) => j !== i) })} className="inline-flex items-center gap-1.5 self-end text-sm text-red-700 hover:underline">
                <Trash2 className="size-4" aria-hidden /> Delete code
              </button>
            </div>
          );
        })}
        <button
          onClick={() => setDraft({ ...draft, coupons: [...c, { code: "NEWCODE", label: "10% off", pct: 0.1, expires: new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10) }] })}
          className="inline-flex items-center gap-1.5 self-start rounded-full px-3 py-1.5 text-sm text-[#7a1230] ring-1 ring-[#7a1230]/30 hover:bg-white"
        >
          <Plus className="size-4" aria-hidden /> Add a code
        </button>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="First-visit offer">
          <PercentField label="Discount on the first purchase" value={draft.welcome.pct} onChange={(v) => setDraft({ ...draft, welcome: { ...draft.welcome, pct: v } })} />
          <NumberField label="For how long after the first visit" suffix="hours" value={draft.welcome.hours} onChange={(v) => setDraft({ ...draft, welcome: { ...draft.welcome, hours: v } })} help="The countdown in the offer bar is real: it never restarts." />
        </Card>
        <Card title="Referrals">
          <NumberField label="Friend's discount" suffix="₹" value={draft.referral.friendDiscount} onChange={(v) => setDraft({ ...draft, referral: { ...draft.referral, friendDiscount: v } })} />
          <NumberField label="Credit for the referrer, per friend who buys" suffix="₹" value={draft.referral.referrerCredit} onChange={(v) => setDraft({ ...draft, referral: { ...draft.referral, referrerCredit: v } })} />
        </Card>
        <Card title="After purchase">
          <NumberField label="Rounds of changes included" value={draft.freeEdits} onChange={(v) => setDraft({ ...draft, freeEdits: v })} help="Re-downloading a version is always free." />
        </Card>
        <Card title="Made-for-you service">
          <NumberField label="Price" suffix="₹" value={draft.doneForYou.price} onChange={(v) => setDraft({ ...draft, doneForYou: { ...draft.doneForYou, price: v } })} />
          <NumberField label="First draft in" suffix="days" value={draft.doneForYou.firstDraftDays} onChange={(v) => setDraft({ ...draft, doneForYou: { ...draft.doneForYou, firstDraftDays: v } })} />
          <NumberField label="Revision rounds" value={draft.doneForYou.revisions} onChange={(v) => setDraft({ ...draft, doneForYou: { ...draft.doneForYou, revisions: v } })} />
        </Card>
      </div>
      <SaveBar onSave={save} onReset={reset} state={state} />
    </Page>
  );
}
