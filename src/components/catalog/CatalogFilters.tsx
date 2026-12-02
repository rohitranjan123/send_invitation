"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { BADGES, PRICE_BANDS, STYLES, TRADITIONS, type Badge, type PriceBand } from "@/lib/catalog/shared";
import { OCCASIONS, type OccasionId } from "@/remotion/occasions";

export type FacetCounts = {
  occasion: Partial<Record<OccasionId, number>>;
  tradition: Record<string, number>;
  style: Record<string, number>;
  badge: Record<string, number>;
  price: Record<string, number>;
};

/** Filters for the templates page. Every change updates the address, so filtered pages can be shared and bookmarked. */
export function CatalogFilters({ counts, open, onClose }: { counts: FacetCounts; open?: boolean; onClose?: () => void }) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [pending, start] = useTransition();
  const selected = (k: string) => (sp.get(k) ?? "").split(",").filter(Boolean);

  const toggle = (k: string, v: string) => {
    const cur = selected(k);
    const next = cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v];
    const q = new URLSearchParams(sp.toString());
    if (next.length) q.set(k, next.join(","));
    else q.delete(k);
    q.delete("page");
    start(() => router.replace(`${pathname}?${q.toString()}`, { scroll: false }));
  };
  const clear = () => {
    const q = new URLSearchParams();
    for (const k of ["format", "q", "sort"]) if (sp.get(k)) q.set(k, sp.get(k)!);
    start(() => router.replace(`${pathname}?${q.toString()}`, { scroll: false }));
  };
  const any = ["occasion", "tradition", "style", "badge", "price"].some((k) => selected(k).length);

  const group = (k: string, title: string, options: [string, string, number][]) => (
    <fieldset key={k} className="flex flex-col gap-1.5 border-t border-stone-900/5 pt-4">
      <legend className="mb-1 text-sm font-semibold text-stone-900">{title}</legend>
      {options.map(([v, label, n]) => (
        <label key={v} className={`flex cursor-pointer items-center gap-2.5 text-sm ${n === 0 && !selected(k).includes(v) ? "text-stone-400" : "text-stone-700"}`}>
          <input type="checkbox" checked={selected(k).includes(v)} onChange={() => toggle(k, v)} className="size-4 accent-[#7a1230]" />
          <span className="flex-1">{label}</span>
          <span className="text-xs text-stone-400 tabular-nums">{n}</span>
        </label>
      ))}
    </fieldset>
  );

  return (
    <aside
      aria-label="Filters"
      className={`${open ? "fixed inset-0 z-50 overflow-y-auto bg-[#fbf7f1] p-5" : "hidden"} lg:static lg:block lg:p-0`}
      aria-busy={pending}
    >
      <div className="flex items-center justify-between pb-3">
        <h2 className="flex items-center gap-2 font-medium text-stone-900">
          <SlidersHorizontal className="size-4" aria-hidden /> Filters
        </h2>
        <div className="flex items-center gap-3">
          {any && (
            <button onClick={clear} className="text-sm text-[#7a1230] underline-offset-4 hover:underline">
              Clear all
            </button>
          )}
          {onClose && (
            <button onClick={onClose} aria-label="Close filters" className="flex size-9 items-center justify-center rounded-full hover:bg-stone-200 lg:hidden">
              <X className="size-5" aria-hidden />
            </button>
          )}
        </div>
      </div>
      <div className="flex flex-col gap-4">
        {group("badge", "Collections", (Object.keys(BADGES) as Badge[]).map((b) => [b, BADGES[b], counts.badge[b] ?? 0]))}
        {group("occasion", "Occasion", (Object.keys(OCCASIONS) as OccasionId[]).map((o) => [o, OCCASIONS[o].label, counts.occasion[o] ?? 0] as [string, string, number]).filter(([v, , n]) => n > 0 || selected("occasion").includes(v)))}
        {group("tradition", "Tradition and culture", Object.entries(TRADITIONS).map(([v, l]) => [v, l, counts.tradition[v] ?? 0]))}
        {group("style", "Style", Object.entries(STYLES).map(([v, l]) => [v, l, counts.style[v] ?? 0]))}
        {group("price", "Price", (Object.keys(PRICE_BANDS) as PriceBand[]).map((b) => [b, PRICE_BANDS[b], counts.price[b] ?? 0]))}
      </div>
      {onClose && (
        <button onClick={onClose} className="mt-6 h-12 w-full rounded-full bg-stone-900 font-medium text-white lg:hidden">
          Show results
        </button>
      )}
    </aside>
  );
}
