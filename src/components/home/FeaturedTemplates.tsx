import Link from "next/link";
import { connection } from "next/server";
import { ArrowRight, FileText, Film, Globe } from "lucide-react";
import { CatalogGrid } from "@/components/catalog/CatalogGrid";
import { catalog, filterCatalog } from "@/lib/catalog/catalog";

/** A few designs on the home page (featured first), and the way into the full catalogue. */
export async function FeaturedTemplates() {
  await connection();
  const all = catalog();
  const { items } = filterCatalog(all, { sort: "popular" });
  const counts = { video: all.filter((i) => i.formats.includes("video")).length, pdf: all.filter((i) => i.formats.includes("pdf")).length, website: all.filter((i) => i.formats.includes("website")).length };
  return (
    <section id="templates" aria-labelledby="templates-title" className="scroll-mt-20">
      <div className="mb-8 flex flex-col items-center gap-3 text-center">
        <p className="text-xs font-semibold tracking-[0.3em] text-[#9b2335] uppercase">Templates</p>
        <h2 id="templates-title" className="font-display text-4xl text-stone-900 sm:text-5xl">
          Find the one that feels right
        </h2>
        <nav aria-label="Browse by format" className="mt-2 flex flex-wrap justify-center gap-2">
          {(
            [
              ["video", "Video invites", Film, counts.video],
              ["pdf", "PDF cards", FileText, counts.pdf],
              ["website", "Website invites", Globe, counts.website],
            ] as const
          ).map(([f, label, Icon, n]) => (
            <Link key={f} href={`/templates?format=${f}`} className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-4 text-sm font-medium text-stone-800 ring-1 ring-stone-900/10 hover:ring-[#9b2335]/40">
              <Icon className="size-4" aria-hidden /> {label} <span className="text-xs text-stone-400">{n}</span>
            </Link>
          ))}
        </nav>
      </div>
      <CatalogGrid items={items.slice(0, 8)} />
      <div className="mt-8 flex justify-center">
        <Link href="/templates" className="inline-flex h-12 items-center gap-2 rounded-full bg-stone-900 px-6 font-medium text-white hover:bg-stone-800">
          See all {all.length} templates <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
    </section>
  );
}
