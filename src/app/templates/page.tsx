import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ChevronLeft, ChevronRight, FileText, Film, Globe, LayoutGrid } from "lucide-react";
import { CatalogFilters } from "@/components/catalog/CatalogFilters";
import { CatalogGrid } from "@/components/catalog/CatalogGrid";
import { CatalogToolbar } from "@/components/catalog/CatalogToolbar";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { BADGES, catalog, filterCatalog, parseQuery, PRICE_BANDS, STYLES, TRADITIONS, type Badge, type PriceBand } from "@/lib/catalog/catalog";
import { OCCASION_IDS, OCCASIONS } from "@/remotion/occasions";

export const metadata: Metadata = {
  title: "Invitation templates: video, PDF and website · Invite Studio",
  description: "Browse wedding, engagement, birthday, griha pravesh and puja invitation templates. Filter by format, occasion, tradition, style and price.",
};

type SP = Record<string, string | string[] | undefined>;

const TABS = [
  { id: "", label: "All", icon: LayoutGrid },
  { id: "video", label: "Video", icon: Film },
  { id: "pdf", label: "PDF cards", icon: FileText },
  { id: "website", label: "Website", icon: Globe },
] as const;

function href(sp: SP, patch: Record<string, string | null>) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) if (typeof v === "string" && v) q.set(k, v);
  for (const [k, v] of Object.entries(patch)) {
    if (v) q.set(k, v);
    else q.delete(k);
  }
  const s = q.toString();
  return `/templates${s ? `?${s}` : ""}`;
}

async function Catalogue({ searchParams }: { searchParams: Promise<SP> }) {
  await connection();
  const sp = await searchParams;
  const query = parseQuery(sp);
  const { items, total, page, pages, facets } = filterCatalog(catalog(), query);
  const counts = {
    occasion: Object.fromEntries(OCCASION_IDS.map((o) => [o, facets.occasion(o)])),
    tradition: Object.fromEntries(Object.keys(TRADITIONS).map((t) => [t, facets.tradition(t)])),
    style: Object.fromEntries(Object.keys(STYLES).map((s) => [s, facets.style(s)])),
    badge: Object.fromEntries((Object.keys(BADGES) as Badge[]).map((b) => [b, facets.badge(b)])),
    price: Object.fromEntries((Object.keys(PRICE_BANDS) as PriceBand[]).map((b) => [b, facets.price(b)])),
  };
  const occasionTitle = query.occasion?.length === 1 ? OCCASIONS[query.occasion[0]].label : null;

  return (
    <>
      <header className="flex flex-col items-center gap-3 text-center">
        <p className="text-xs font-semibold tracking-[0.3em] text-[#9b2335] uppercase">Templates</p>
        <h1 className="font-display text-5xl sm:text-6xl">{occasionTitle ? `${occasionTitle} invitations` : "Find the one that feels right"}</h1>
        <p className="max-w-xl text-stone-600">Every design is free to edit with your own names and preview. Video and website designs work in 12 languages; PDF cards are made to print.</p>
      </header>

      <nav aria-label="Format" className="flex flex-wrap justify-center gap-2">
        {TABS.map(({ id, label, icon: Icon }) => {
          const active = (query.format ?? "") === id;
          const n = id ? facets.format[id] : facets.format.all;
          return (
            <Link
              key={id || "all"}
              href={href(sp, { format: id || null, page: null })}
              aria-current={active ? "page" : undefined}
              className={`inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-medium ring-1 transition ${active ? "bg-[#7a1230] text-white ring-[#7a1230]" : "bg-white text-stone-700 ring-stone-900/10 hover:ring-[#9b2335]/40"}`}
            >
              <Icon className="size-4" aria-hidden /> {label}
              <span className={`text-xs tabular-nums ${active ? "text-white/80" : "text-stone-400"}`}>{n}</span>
            </Link>
          );
        })}
      </nav>

      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        <CatalogFilters counts={counts} />
        <div className="flex min-w-0 flex-col gap-5">
          <CatalogToolbar total={total} counts={counts} />
          {items.length ? (
            <CatalogGrid items={items} format={query.format} />
          ) : (
            <p className="rounded-2xl bg-white p-10 text-center text-stone-600 ring-1 ring-stone-900/5">
              No designs match all of these filters. <Link href={href({ format: sp.format }, {})} className="font-medium text-[#7a1230] underline underline-offset-4">Clear the filters</Link>
            </p>
          )}
          {pages > 1 && (
            <nav aria-label="Pages" className="flex items-center justify-center gap-2">
              {page > 1 && (
                <Link href={href(sp, { page: String(page - 1) })} className="inline-flex h-10 items-center gap-1 rounded-full bg-white px-4 text-sm ring-1 ring-stone-900/10">
                  <ChevronLeft className="size-4" aria-hidden /> Previous
                </Link>
              )}
              {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
                <Link
                  key={n}
                  href={href(sp, { page: n === 1 ? null : String(n) })}
                  aria-current={n === page ? "page" : undefined}
                  className={`flex size-10 items-center justify-center rounded-full text-sm ${n === page ? "bg-stone-900 text-white" : "bg-white ring-1 ring-stone-900/10"}`}
                >
                  {n}
                </Link>
              ))}
              {page < pages && (
                <Link href={href(sp, { page: String(page + 1) })} className="inline-flex h-10 items-center gap-1 rounded-full bg-white px-4 text-sm ring-1 ring-stone-900/10">
                  Next <ChevronRight className="size-4" aria-hidden />
                </Link>
              )}
            </nav>
          )}
        </div>
      </div>
    </>
  );
}

/** Every design, with format tabs, filters, search, sorting and pages. */
export default function TemplatesPage({ searchParams }: { searchParams: Promise<SP> }) {
  return (
    <div className="min-h-screen bg-[#fbf7f1] text-stone-900">
      <SiteHeader />
      <main id="main" className="mx-auto flex max-w-7xl flex-col gap-8 px-5 py-12">
        <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-white/60" />}>
          <Catalogue searchParams={searchParams} />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
