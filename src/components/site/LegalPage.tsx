import Link from "next/link";
import { SiteHeader } from "@/components/site/SiteHeader";
import { LEGAL } from "@/lib/legal";

export type LegalSection = { title: string; body: (string | string[])[] };

/** Shared layout for the Terms, Privacy and Refund pages: a contents list and numbered sections. */
export function LegalPage({ title, intro, sections }: { title: string; intro: string; sections: LegalSection[] }) {
  const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return (
    <div className="min-h-screen bg-[#fbf7f1] text-stone-900">
      <SiteHeader cta={false} />
      <main id="main" className="mx-auto grid max-w-6xl gap-10 px-5 py-12 lg:grid-cols-[240px_1fr]">
        <nav aria-label="Contents" className="hidden lg:block">
          <div className="sticky top-24 flex flex-col gap-1 text-sm">
            <p className="mb-2 text-xs font-semibold tracking-widest text-stone-500 uppercase">Contents</p>
            {sections.map((s, i) => (
              <a key={s.title} href={`#${slug(s.title)}`} className="rounded px-2 py-1 text-stone-600 hover:bg-white hover:text-stone-900">
                {i + 1}. {s.title}
              </a>
            ))}
            <div className="mt-4 flex flex-col gap-1 border-t border-stone-200 pt-4">
              <Link href="/terms" className="px-2 py-1 text-stone-600 hover:text-stone-900">
                Terms of service
              </Link>
              <Link href="/privacy" className="px-2 py-1 text-stone-600 hover:text-stone-900">
                Privacy policy
              </Link>
              <Link href="/refunds" className="px-2 py-1 text-stone-600 hover:text-stone-900">
                Refunds and cancellations
              </Link>
            </div>
          </div>
        </nav>
        <article className="max-w-3xl">
          <h1 className="font-display text-5xl">{title}</h1>
          <p className="mt-2 text-sm text-stone-500">Last updated {LEGAL.updated}</p>
          <p className="mt-6 text-stone-700">{intro}</p>
          {sections.map((s, i) => (
            <section key={s.title} id={slug(s.title)} className="mt-10 scroll-mt-24">
              <h2 className="text-xl font-semibold">
                {i + 1}. {s.title}
              </h2>
              {s.body.map((b, j) =>
                Array.isArray(b) ? (
                  <ul key={j} className="mt-3 list-disc space-y-1.5 pl-6 text-stone-700">
                    {b.map((li) => (
                      <li key={li}>{li}</li>
                    ))}
                  </ul>
                ) : (
                  <p key={j} className="mt-3 leading-relaxed text-stone-700">
                    {b}
                  </p>
                ),
              )}
            </section>
          ))}
          <section className="mt-12 rounded-2xl bg-white p-5 text-sm text-stone-700 ring-1 ring-stone-200">
            <p className="font-medium text-stone-900">Contact and grievances</p>
            <p className="mt-1">
              {LEGAL.company}, {LEGAL.address}. Email {LEGAL.email}, phone {LEGAL.phone}.
            </p>
            <p className="mt-1">
              Grievance Officer: {LEGAL.grievanceOfficer}, {LEGAL.grievanceEmail}. We acknowledge complaints within 48 hours and resolve them within one month.
            </p>
          </section>
        </article>
      </main>
    </div>
  );
}
