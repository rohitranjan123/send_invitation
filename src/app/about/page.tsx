import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Globe, HeartHandshake, Languages, Palette, ShieldCheck, Sparkles } from "lucide-react";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { StartButton } from "@/components/start/StartModal";

export const metadata: Metadata = {
  title: "About us · Invite Studio",
  description: "Why we built Invite Studio: beautiful Indian invitations in minutes, in your language, at a fair price.",
};

const NUMBERS = [
  { n: "12", label: "Indian languages" },
  { n: "34", label: "occasions, from roka to retirement" },
  { n: "3", label: "ways to invite: video, PDF, website" },
  { n: "24×7", label: "help on WhatsApp" },
];

const VALUES = [
  { icon: Palette, title: "Made to be beautiful", text: "Original, hand-finished designs with motion that feels like the occasion, not a slideshow." },
  { icon: Languages, title: "In your language", text: "Fonts, wording and dates change with the language, from Hindi and Tamil to Urdu, so every elder can read it." },
  { icon: Sparkles, title: "Minutes, not days", text: "See your own names on real designs straight away. No back-and-forth with a designer unless you want one." },
  { icon: Globe, title: "More than a file", text: "A website invite where guests reply, with maps, personal guest links and a shared album keeps the whole celebration in one place." },
  { icon: ShieldCheck, title: "Honest by design", text: "Free previews, prices with GST included, real sales with real end dates, and no fake reviews or pressure tactics." },
  { icon: HeartHandshake, title: "People behind it", text: "A real person answers on WhatsApp, day and night, and our designers can make the whole invite for you." },
];

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-[#fbf7f1] text-stone-900">
      <SiteHeader />
      <main id="main">
        <section className="relative overflow-hidden bg-gradient-to-br from-[#7a1230] to-[#2a0610] text-amber-50">
          <div className="pointer-events-none absolute -top-24 -right-24 size-96 rounded-full bg-[#e0b050]/20 blur-3xl" aria-hidden />
          <div className="relative mx-auto flex max-w-4xl flex-col items-center gap-5 px-5 py-24 text-center">
            <p className="text-xs font-semibold tracking-[0.35em] text-amber-200 uppercase">About us</p>
            <h1 className="font-display text-5xl leading-[1.05] sm:text-7xl">
              Every celebration deserves an invitation that feels <em>like it</em>.
            </h1>
            <p className="max-w-2xl text-lg text-amber-100/90">
              Invite Studio began with a simple frustration: beautiful invitations meant days of waiting and endless back-and-forth, and quick ones looked like everyone else&apos;s. We
              built a studio where anyone can make a stunning video, card or website invite in their own language, in minutes, and pay only when it&apos;s perfect.
            </p>
          </div>
        </section>

        <section aria-label="In numbers" className="border-b border-stone-900/5 bg-white/60">
          <dl className="mx-auto grid max-w-5xl grid-cols-2 gap-6 px-5 py-10 text-center md:grid-cols-4">
            {NUMBERS.map((x) => (
              <div key={x.label}>
                <dt className="sr-only">{x.label}</dt>
                <dd>
                  <span className="block font-display text-5xl text-[#7a1230]">{x.n}</span>
                  <span className="text-sm text-stone-600">{x.label}</span>
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="values-title" className="mx-auto max-w-6xl px-5 py-20">
          <h2 id="values-title" className="mb-10 text-center font-display text-4xl sm:text-5xl">
            What we stand for
          </h2>
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {VALUES.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex flex-col gap-3 rounded-3xl bg-white p-6 ring-1 ring-stone-900/5 transition hover:-translate-y-1 hover:shadow-[0_20px_40px_-25px_rgba(60,30,10,0.45)]">
                <span className="flex size-12 items-center justify-center rounded-full bg-[#fbf7f1] text-[#9b2335] ring-1 ring-stone-900/5">
                  <Icon className="size-5" strokeWidth={1.75} aria-hidden />
                </span>
                <h3 className="font-display text-2xl">{title}</h3>
                <p className="text-stone-600">{text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="px-5 pb-20">
          <div className="mx-auto flex max-w-4xl flex-col items-center gap-5 rounded-[2rem] bg-white px-6 py-14 text-center ring-1 ring-stone-900/5">
            <h2 className="font-display text-4xl">Let&apos;s make yours</h2>
            <p className="max-w-md text-stone-600">Pick the occasion, type the names, and watch it come to life. Questions first? We&apos;re a message away.</p>
            <div className="flex flex-wrap justify-center gap-3">
              <StartButton className="inline-flex h-12 items-center gap-2 rounded-full bg-gradient-to-br from-[#9b2335] to-[#6b1020] px-6 font-medium text-amber-50 hover:brightness-110">
                Start free <ArrowRight className="size-4" aria-hidden />
              </StartButton>
              <Link href="/contact" className="inline-flex h-12 items-center rounded-full px-6 font-medium ring-1 ring-stone-900/15 hover:bg-stone-50">
                Contact us
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
