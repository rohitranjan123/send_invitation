import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ChevronRight } from "lucide-react";
import { CatalogGrid } from "@/components/catalog/CatalogGrid";
import { TemplateDetail } from "@/components/catalog/TemplateDetail";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { catalog, STYLES, TRADITIONS } from "@/lib/catalog/catalog";
import { OCCASIONS } from "@/remotion/occasions";
import { shownPrice } from "@/lib/commerce/prices";
import { SEO } from "@/lib/settings/live";
import { getTemplate, listTemplates } from "@/lib/templates/registry";

export function generateStaticParams() {
  return listTemplates().map((t) => ({ id: t.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const t = getTemplate(id);
  if (!t) return { title: "Template" };
  const kind = t.formats.includes("pdf") ? "PDF card" : "video and website";
  const title = `${t.name}: ${kind} invitation · Invite Studio`;
  return { title, description: t.description, alternates: { canonical: `/templates/${id}` }, openGraph: { title, description: t.description, url: `/templates/${id}` } };
}

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const all = catalog();
  const item = all.find((i) => i.id === id);
  if (!item) notFound();
  const related = all.filter((i) => i.id !== id && i.occasions.some((o) => item.occasions.includes(o))).slice(0, 4);
  return (
    <>
      <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-sm text-stone-500">
        <Link href="/templates" className="hover:text-stone-900">
          Templates
        </Link>
        <ChevronRight className="size-4" aria-hidden />
        <Link href={`/invitations/${item.occasions[0]}`} className="hover:text-stone-900">
          {OCCASIONS[item.occasions[0]].label}
        </Link>
        <ChevronRight className="size-4" aria-hidden />
        <span className="text-stone-800">{item.name}</span>
      </nav>
      <TemplateDetail item={item} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([
            {
              "@context": "https://schema.org",
              "@type": "Product",
              name: `${item.name} ${item.formats.includes("pdf") ? "PDF invitation card" : "video invitation"}`,
              description: item.description,
              image: item.poster ? `${SEO.siteUrl}${item.poster}` : undefined,
              brand: { "@type": "Brand", name: "Invite Studio" },
              category: "Digital invitation",
              offers: item.formats.map((f) => {
                const p = shownPrice(item.id, f);
                return {
                  "@type": "Offer",
                  name: f === "pdf" ? "PDF card" : f === "video" ? "Video invite" : "Website invite",
                  price: p.now,
                  priceCurrency: "INR",
                  availability: "https://schema.org/InStock",
                  url: `${SEO.siteUrl}/templates/${item.id}`,
                  ...(p.sale ? { priceValidUntil: new Date(p.sale.ends).toISOString().slice(0, 10) } : {}),
                };
              }),
            },
            {
              "@context": "https://schema.org",
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Templates", item: `${SEO.siteUrl}/templates` },
                { "@type": "ListItem", position: 2, name: OCCASIONS[item.occasions[0]].label, item: `${SEO.siteUrl}/invitations/${item.occasions[0]}` },
                { "@type": "ListItem", position: 3, name: item.name, item: `${SEO.siteUrl}/templates/${item.id}` },
              ],
            },
          ]),
        }}
      />
      <dl className="grid gap-4 rounded-3xl bg-white p-6 text-sm ring-1 ring-stone-900/5 sm:grid-cols-3">
        <div>
          <dt className="text-stone-500">Occasions</dt>
          <dd className="text-stone-900">{item.occasions.map((o) => OCCASIONS[o].label).join(", ")}</dd>
        </div>
        <div>
          <dt className="text-stone-500">Tradition</dt>
          <dd className="text-stone-900">{TRADITIONS[item.tradition]}</dd>
        </div>
        <div>
          <dt className="text-stone-500">Style</dt>
          <dd className="text-stone-900">{item.style.map((s) => STYLES[s]).join(", ")}</dd>
        </div>
      </dl>
      {related.length > 0 && (
        <section aria-labelledby="related" className="flex flex-col gap-4">
          <h2 id="related" className="font-display text-3xl">
            You may also like
          </h2>
          <CatalogGrid items={related} />
        </section>
      )}
    </>
  );
}

/** One design: big preview, details, like and share, and the way into the editor. Share links point here. */
export default function TemplatePage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <div className="min-h-screen bg-[#fbf7f1] text-stone-900">
      <SiteHeader />
      <main id="main" className="mx-auto flex max-w-6xl flex-col gap-8 px-5 py-10">
        <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-white/60" />}>
          <Detail params={params} />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
