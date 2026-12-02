import type { Metadata } from "next";
import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { FaqList } from "@/components/site/FaqList";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { faqGroups, faqJsonLd } from "@/lib/site/faq";
import { whatsappLink } from "@/lib/site/contact";

export const metadata: Metadata = {
  title: "Questions and answers · Invite Studio",
  description: "Everything about video, PDF and website invitations: prices, offers, changes after purchase, guest replies (RSVP), languages, the map QR code and more.",
};

export default function FaqPage() {
  return (
    <div className="min-h-screen bg-[#fbf7f1] text-stone-900">
      <SiteHeader />
      <main id="main" className="mx-auto flex max-w-6xl flex-col gap-10 px-5 py-14">
        <header className="flex flex-col items-center gap-3 text-center">
          <p className="text-xs font-semibold tracking-[0.3em] text-[#9b2335] uppercase">Help centre</p>
          <h1 className="font-display text-5xl sm:text-6xl">Questions, answered</h1>
          <p className="max-w-xl text-stone-600">Everything about making, buying, changing and sharing your invitation. Can&apos;t find it? We&apos;re on WhatsApp day and night.</p>
          <div className="flex flex-wrap justify-center gap-3">
            <a href={whatsappLink("Hi! I have a question.")} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center gap-2 rounded-full bg-[#075e54] px-5 font-medium text-white hover:brightness-110">
              <MessageCircle className="size-4" aria-hidden /> Ask on WhatsApp
            </a>
            <Link href="/contact" className="inline-flex h-11 items-center rounded-full bg-white px-5 font-medium ring-1 ring-stone-900/10 hover:bg-stone-50">
              Contact us
            </Link>
          </div>
        </header>
        <FaqList groups={faqGroups()} />
      </main>
      <SiteFooter />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd(faqGroups().flatMap((g) => g.items))) }} />
    </div>
  );
}
