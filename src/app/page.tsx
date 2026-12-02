import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, Clock, FileText, Languages, Music2, PartyPopper } from "lucide-react";
import { HeroShowcase } from "@/components/home/HeroShowcase";
import { HowItWorks } from "@/components/home/HowItWorks";
import { Pricing } from "@/components/home/Pricing";
import { Reviews } from "@/components/home/Reviews";
import { SiteHeader } from "@/components/site/SiteHeader";
import { TrackView } from "@/components/site/TrackView";
import { WhatsAppHelp } from "@/components/site/WhatsAppHelp";
import { TemplateGallery } from "@/components/TemplateGallery";
import { inr } from "@/lib/commerce/config";
import { lowestPrice } from "@/lib/commerce/prices";
import { resolveTemplateProps } from "@/lib/props/resolve";
import { OCCASIONS, type OccasionId } from "@/remotion/occasions";
import { TEMPLATES } from "@/remotion/templates";

/** One tap from the home page straight to "whose is it?" for the most common occasions. */
const QUICK_OCCASIONS: OccasionId[] = ["wedding", "engagement", "birthday", "housewarming", "religious", "baby"];

const FEATURES = [
  { icon: Clock, title: "Ready in minutes", text: "No 48-hour wait for a designer" },
  { icon: Languages, title: "12 Indian languages", text: "Hindi to Urdu, with matching fonts" },
  { icon: PartyPopper, title: "34 occasions", text: "Weddings, birthdays, pujas, openings" },
  { icon: FileText, title: "Video or print-ready PDF", text: "WhatsApp-size and HD files included" },
  { icon: Music2, title: "Music you can trim", text: "Pick a track, set the fades" },
];

export default function Home() {
  const templates = TEMPLATES.map((t) => resolveTemplateProps(t));
  return (
    <div className="min-h-screen bg-[#fbf7f1] text-stone-900">
      <SiteHeader />

      <main id="main">
        {/* Hero: the promise, the free action, and the product itself */}
        <section className="relative overflow-hidden" aria-labelledby="hero-title">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_75%_40%,rgba(184,134,11,0.12),transparent),radial-gradient(40%_40%_at_10%_10%,rgba(155,35,53,0.08),transparent)]" />
          <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-5 pt-14 pb-20 lg:grid-cols-[1.05fr_1fr] lg:pt-20">
            <div className="flex min-w-0 flex-col items-start gap-6">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1 text-xs text-stone-700 ring-1 ring-stone-900/10">
                <span className="size-1.5 rounded-full bg-[#b8860b]" aria-hidden /> Free to try · no sign-up
              </span>
              <h1 id="hero-title" className="font-display text-5xl leading-[1.02] font-medium tracking-tight text-stone-900 sm:text-6xl lg:text-7xl">
                Invitations that feel like <em className="text-[#9b2335]">the occasion</em>.
              </h1>
              <p className="max-w-lg text-lg text-stone-700">
                Animated video invites and elegant PDF cards for weddings, birthdays, griha pravesh, pujas and more. See your own names on real designs in
                under a minute, in your language.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/start"
                  className="inline-flex items-center gap-2 rounded-full bg-gradient-to-br from-[#9b2335] to-[#6b1020] px-6 py-3 font-medium text-amber-50 shadow-[0_12px_30px_-12px_rgba(107,16,32,0.7)] transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b8860b]"
                >
                  See your names on an invite <ArrowRight className="size-4" aria-hidden />
                </Link>
                <a
                  href="#templates"
                  className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 font-medium text-stone-900 ring-1 ring-stone-900/10 transition hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b8860b]"
                >
                  Browse templates
                </a>
              </div>
              <nav aria-label="Start with an occasion" className="flex flex-col gap-2">
                <span className="text-sm text-stone-600">Or start straight from your occasion:</span>
                <ul className="flex flex-wrap gap-2">
                  {QUICK_OCCASIONS.map((id) => (
                    <li key={id}>
                      <Link
                        href={`/start?occasion=${id}`}
                        className="inline-flex h-9 items-center rounded-full bg-white/80 px-3.5 text-sm text-stone-800 ring-1 ring-stone-900/10 transition hover:bg-white hover:ring-[#9b2335]/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b8860b]"
                      >
                        {OCCASIONS[id].label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
              <p className="text-sm text-stone-600">
                Pay only to download: videos from {inr(lowestPrice("video", templates.map((t) => t.id)))}, PDFs from {inr(lowestPrice("pdf", templates.map((t) => t.id)))}, GST included.
              </p>
            </div>
            <HeroShowcase templates={templates} />
          </div>
        </section>

        {/* Why us, in one line each */}
        <section aria-label="Why Invite Studio" className="border-y border-stone-900/5 bg-white/60">
          <ul className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-5 py-8 md:grid-cols-3 lg:grid-cols-5">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#fbf7f1] text-[#9b2335] ring-1 ring-stone-900/5">
                  <Icon className="size-5" strokeWidth={1.75} aria-hidden />
                </span>
                <div>
                  <p className="font-medium text-stone-900">{title}</p>
                  <p className="text-sm text-stone-600">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <div className="mx-auto max-w-7xl px-5 py-20">
          <TemplateGallery templates={templates} />
        </div>

        <HowItWorks />
        <Suspense fallback={null}>
          <Reviews />
        </Suspense>
        <Pricing />

        {/* Final call to action */}
        <section className="px-5 pb-20">
          <div className="mx-auto flex max-w-5xl flex-col items-center gap-5 rounded-[2rem] bg-gradient-to-br from-[#7a1230] to-[#3f0918] px-6 py-14 text-center text-amber-50">
            <h2 className="font-display text-4xl sm:text-5xl">Your invite is a minute away</h2>
            <p className="max-w-md text-amber-100/90">Pick the occasion, type the names, and watch it come to life. Free until you download.</p>
            <Link
              href="/start"
              className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 font-medium text-stone-900 transition hover:bg-amber-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200"
            >
              Start free <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-stone-900/5">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-5 py-8 text-sm text-stone-600 sm:flex-row">
          <span className="font-display text-lg text-stone-800">
            Invite <em>Studio</em>
          </span>
          <span>Original designs · licensed music · no film songs</span>
          <nav aria-label="Legal" className="flex gap-4">
            <Link href="/terms" className="hover:text-stone-900">
              Terms
            </Link>
            <Link href="/privacy" className="hover:text-stone-900">
              Privacy
            </Link>
            <Link href="/refunds" className="hover:text-stone-900">
              Refunds
            </Link>
          </nav>
        </div>
      </footer>
      <WhatsAppHelp context="home page" />
      <TrackView event="home_view" />
    </div>
  );
}
