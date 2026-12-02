"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { SORTS } from "@/lib/catalog/shared";
import { CatalogFilters, type FacetCounts } from "./CatalogFilters";

/** Search, sort and (on phones) the filters button. */
export function CatalogToolbar({ total, counts }: { total: number; counts: FacetCounts }) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [q, setQ] = useState(sp.get("q") ?? "");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [, start] = useTransition();
  const set = (k: string, v: string) => {
    const p = new URLSearchParams(sp.toString());
    if (v) p.set(k, v);
    else p.delete(k);
    p.delete("page");
    start(() => router.replace(`${pathname}?${p.toString()}`, { scroll: false }));
  };
  return (
    <div className="flex flex-wrap items-center gap-3">
      <form
        role="search"
        className="relative min-w-52 flex-1"
        onSubmit={(e) => {
          e.preventDefault();
          set("q", q.trim());
        }}
      >
        <label htmlFor="catalog-q" className="sr-only">
          Search designs
        </label>
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-stone-400" aria-hidden />
        <input
          id="catalog-q"
          type="search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            if (!e.target.value) set("q", "");
          }}
          placeholder="Search: floral, royal, haldi…"
          className="h-11 w-full rounded-full bg-white pr-4 pl-10 text-sm ring-1 ring-stone-900/10 outline-none focus:ring-2 focus:ring-[#b8860b]"
        />
      </form>
      <p className="text-sm text-stone-600" aria-live="polite">
        {total} design{total === 1 ? "" : "s"}
      </p>
      <label className="flex items-center gap-2 text-sm text-stone-600">
        Sort
        <select
          value={sp.get("sort") ?? "popular"}
          onChange={(e) => set("sort", e.target.value === "popular" ? "" : e.target.value)}
          className="h-11 rounded-full bg-white px-3 text-sm text-stone-900 ring-1 ring-stone-900/10 outline-none focus:ring-2 focus:ring-[#b8860b]"
        >
          {Object.entries(SORTS).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      </label>
      <button onClick={() => setFiltersOpen(true)} className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-4 text-sm ring-1 ring-stone-900/10 lg:hidden">
        <SlidersHorizontal className="size-4" aria-hidden /> Filters
      </button>
      {filtersOpen && <CatalogFilters counts={counts} open onClose={() => setFiltersOpen(false)} />}
    </div>
  );
}
