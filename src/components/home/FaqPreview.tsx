import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { FaqItem } from "@/components/site/FaqList";
import { faqJsonLd, topFaqs } from "@/lib/site/faq";

/** The most-asked questions on the home page, with a link to all of them. */
export function FaqPreview() {
  const items = topFaqs();
  return (
    <section id="faq" aria-labelledby="faq-title" className="scroll-mt-20 border-t border-stone-900/5 bg-white/60">
      <div className="mx-auto flex max-w-3xl flex-col gap-6 px-5 py-20">
        <div className="flex flex-col items-center gap-2 text-center">
          <p className="text-xs font-semibold tracking-[0.3em] text-[#9b2335] uppercase">Questions</p>
          <h2 id="faq-title" className="font-display text-4xl text-stone-900 sm:text-5xl">
            Good to know
          </h2>
        </div>
        <div className="flex flex-col gap-3">
          {items.map((f) => (
            <FaqItem key={f.q} q={f.q} a={f.a} />
          ))}
        </div>
        <Link href="/faq" className="inline-flex items-center gap-1.5 self-center font-medium text-[#7a1230] underline-offset-4 hover:underline">
          All questions and answers <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd(items)) }} />
    </section>
  );
}
