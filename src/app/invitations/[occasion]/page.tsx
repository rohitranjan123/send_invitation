import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowRight, Check } from "lucide-react";
import { CatalogGrid } from "@/components/catalog/CatalogGrid";
import { FaqItem } from "@/components/site/FaqList";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { StartButton } from "@/components/start/StartModal";
import { catalog, filterCatalog } from "@/lib/catalog/catalog";
import { genericCopy, OCCASION_COPY } from "@/lib/seo/occasions";
import { SEO } from "@/lib/settings/live";
import { faqJsonLd, topFaqs } from "@/lib/site/faq";
import { OCCASION_IDS, OCCASIONS, type OccasionId } from "@/remotion/occasions";

type Props = { params: Promise<{ occasion: string }> };

export function generateStaticParams() {
  return OCCASION_IDS.map((occasion) => ({ occasion }));
}

const copyFor = (o: OccasionId) => OCCASION_COPY[o] ?? genericCopy(OCCASIONS[o].label);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { occasion } = await params;
  if (!(OCCASION_IDS as readonly string[]).includes(occasion)) return {};
  const c = copyFor(occasion as OccasionId);
  return { title: `${c.h1} · Invite Studio`, description: c.intro.slice(0, 158), alternates: { canonical: `/invitations/${occasion}` }, openGraph: { title: c.h1, description: c.intro, url: `/invitations/${occasion}` } };
}

async function Landing({ params }: Props) {
  await connection();
  const { occasion } = await params;
  if (!(OCCASION_IDS as readonly string[]).includes(occasion)) notFound();
  const o = occasion as OccasionId;
  const c = copyFor(o);
  const { items, total } = filterCatalog(catalog(), { occasion: [o], sort: "popular" });
  const faqs = topFaqs().slice(0, 6);
  return (
    <>
      <header className="flex flex-col items-center gap-4 text-center">
        <nav aria-label="Breadcrumb" className="text-sm text-stone-500">
          <Link href="/templates" className="hover:text-stone-900">
            Templates
          </Link>{" "}
          › {OCCASIONS[o].label}
        </nav>
        <h1 className="max-w-3xl font-display text-5xl leading-tight sm:text-6xl">{c.h1}</h1>
        <p className="max-w-2xl text-lg text-stone-600">{c.intro}</p>
        <ul className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-stone-700">
          {c.points.map((p) => (
            <li key={p} className="flex items-center gap-1.5">
              <Check className="size-4 text-emerald-700" aria-hidden /> {p}
            </li>
          ))}
        </ul>
        <StartButton preset={{ occasion: o }} className="inline-flex h-12 items-center gap-2 rounded-full bg-gradient-to-br from-[#9b2335] to-[#6b1020] px-6 font-medium text-amber-50 hover:brightness-110">
          Make my {OCCASIONS[o].label.toLowerCase()} invite <ArrowRight className="size-4" aria-hidden />
        </StartButton>
        <div className="flex flex-wrap justify-center gap-2 text-sm">
          {(["video", "pdf", "website"] as const).map((f) => (
            <Link key={f} href={`/templates?format=${f}&occasion=${o}`} className="rounded-full bg-white px-4 py-2 ring-1 ring-stone-900/10 hover:ring-[#9b2335]/40">
              {OCCASIONS[o].label} {f === "pdf" ? "PDF cards" : f === "video" ? "videos" : "websites"}
            </Link>
          ))}
        </div>
      </header>
      <section aria-labelledby="designs" className="flex flex-col gap-4">
        <h2 id="designs" className="font-display text-3xl">
          {total} {OCCASIONS[o].label.toLowerCase()} designs
        </h2>
        <CatalogGrid items={items} />
      </section>
      <section aria-labelledby="faq" className="mx-auto flex w-full max-w-3xl flex-col gap-3">
        <h2 id="faq" className="text-center font-display text-3xl">
          Questions
        </h2>
        {faqs.map((f) => (
          <FaqItem key={f.q} q={f.q} a={f.a} />
        ))}
      </section>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([
            {
              "@context": "https://schema.org",
              "@type": "CollectionPage",
              name: c.h1,
              description: c.intro,
              url: `${SEO.siteUrl}/invitations/${o}`,
              mainEntity: { "@type": "ItemList", itemListElement: items.map((t, i) => ({ "@type": "ListItem", position: i + 1, url: `${SEO.siteUrl}/templates/${t.id}`, name: t.name })) },
            },
            faqJsonLd(faqs),
          ]),
        }}
      />
    </>
  );
}

/** A landing page per occasion: what people search for ("wedding invitation video"), with the designs for it. */
export default function OccasionPage(props: Props) {
  return (
    <div className="min-h-screen bg-[#fbf7f1] text-stone-900">
      <SiteHeader />
      <main id="main" className="mx-auto flex max-w-7xl flex-col gap-14 px-5 py-12">
        <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-white/60" />}>
          <Landing {...props} />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
