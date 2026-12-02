import type { Metadata } from "next";
import Link from "next/link";
import { Clock, Mail, MessageCircle, Phone } from "lucide-react";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { CONTACT, socialLinks, whatsappLink } from "@/lib/site/contact";
import { ContactForm } from "./ContactForm";
import { FEATURES } from "@/lib/settings/live";
import { ensureSettings } from "@/lib/settings/store";

export const metadata: Metadata = {
  title: "Contact us · Invite Studio",
  description: `WhatsApp us ${CONTACT.whatsappHours}, call ${CONTACT.phone} or email ${CONTACT.email}.`,
};

export default function ContactPage() {
  ensureSettings();
  const social = socialLinks();
  const card = "flex items-start gap-4 rounded-3xl bg-white p-5 ring-1 ring-stone-900/5 transition hover:-translate-y-0.5 hover:shadow-[0_16px_36px_-22px_rgba(60,30,10,0.45)]";
  return (
    <div className="min-h-screen bg-[#fbf7f1] text-stone-900">
      <SiteHeader />
      <main id="main" className="mx-auto flex max-w-6xl flex-col gap-12 px-5 py-14">
        <header className="flex flex-col items-center gap-3 text-center">
          <p className="text-xs font-semibold tracking-[0.3em] text-[#9b2335] uppercase">Contact us</p>
          <h1 className="font-display text-5xl sm:text-6xl">We&apos;re here, day and night</h1>
          <p className="max-w-xl text-stone-600">Choosing a design, a question about an order, or an invite you want us to make: message us and a real person replies.</p>
        </header>

        <div className="grid gap-8 lg:grid-cols-[1fr_1.2fr]">
          <div className="flex flex-col gap-4">
            <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className={`${card} bg-[#075e54] text-white ring-0`}>
              <MessageCircle className="mt-1 size-6 shrink-0" aria-hidden />
              <span>
                <span className="block font-display text-2xl">WhatsApp chat</span>
                <span className="block text-emerald-50">{CONTACT.phone}</span>
                <span className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-xs">
                  <span className="size-1.5 rounded-full bg-emerald-300" aria-hidden /> Support {CONTACT.whatsappHours}
                </span>
              </span>
            </a>
            <a href={CONTACT.phoneHref} className={card}>
              <Phone className="mt-1 size-6 shrink-0 text-[#9b2335]" aria-hidden />
              <span>
                <span className="block font-display text-2xl">Call us</span>
                <span className="block text-stone-700">{CONTACT.phone}</span>
                <span className="flex items-center gap-1 text-xs text-stone-500">
                  <Clock className="size-3.5" aria-hidden /> {CONTACT.callHours}
                </span>
              </span>
            </a>
            <a href={`mailto:${CONTACT.email}`} className={card}>
              <Mail className="mt-1 size-6 shrink-0 text-[#9b2335]" aria-hidden />
              <span className="min-w-0">
                <span className="block font-display text-2xl">Email</span>
                <span className="block break-all text-stone-700">{CONTACT.email}</span>
                <span className="text-xs text-stone-500">We reply within a working day</span>
              </span>
            </a>
            {social.length > 0 && (
              <div className="rounded-3xl bg-white p-5 ring-1 ring-stone-900/5">
                <p className="mb-2 font-display text-2xl">Follow us</p>
                <ul className="flex flex-wrap gap-2">
                  {social.map((s) => (
                    <li key={s.name}>
                      <a href={s.url} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center rounded-full px-4 text-sm ring-1 ring-stone-900/15 hover:bg-stone-50">
                        {s.name}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <p className="px-1 text-sm text-stone-600">
              Quick answers are in our <Link href="/faq" className="font-medium text-[#7a1230] underline underline-offset-4">FAQ</Link>.
            </p>
          </div>
          {FEATURES.contactForm && (
          <section aria-labelledby="form-title" className="flex flex-col gap-3">
            <h2 id="form-title" className="font-display text-3xl">
              Send us a message
            </h2>
            <ContactForm />
          </section>
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
