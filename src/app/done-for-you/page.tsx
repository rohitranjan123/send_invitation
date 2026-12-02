import type { Metadata } from "next";
import { Check, MessageCircle, Palette, Send } from "lucide-react";
import { DoneForYouForm } from "@/components/service/DoneForYouForm";
import { SiteHeader } from "@/components/site/SiteHeader";
import { DONE_FOR_YOU, inr } from "@/lib/commerce/config";
import { listTemplates } from "@/lib/templates/registry";

export const metadata: Metadata = {
  title: "We'll make it for you · Invite Studio",
  description: `Send us the details and a designer makes your invitation, video or PDF, in your language. ${inr(DONE_FOR_YOU.price)} including GST.`,
};

const STEPS = [
  { icon: Send, title: "Tell us about it", text: "Functions, venues, names and the look you want. Photos if you have them." },
  { icon: MessageCircle, title: "We confirm on WhatsApp", text: "We check the details with you and share the payment link." },
  { icon: Palette, title: `First draft in ${DONE_FOR_YOU.firstDraftDays} days`, text: `Then up to ${DONE_FOR_YOU.revisions} rounds of changes until it's right.` },
];

const INCLUDED = [
  "Every function in one design",
  "Video and PDF versions if you need both",
  "Your language and script, checked by hand",
  "Music of your choice, trimmed to fit",
  "Website invite with guest replies and personal guest links",
  "HD and WhatsApp-size files",
];

/** The made-for-you service: a request form, then a person takes over. */
export default function DoneForYouPage() {
  return (
    <div className="min-h-screen bg-[#fbf7f1] text-stone-900">
      <SiteHeader cta={false} />
      <main id="main" className="mx-auto grid max-w-6xl gap-10 px-5 py-12 lg:grid-cols-[0.9fr_1.1fr] lg:py-16">
        <div className="flex flex-col gap-8">
          <header className="flex flex-col gap-4">
            <p className="text-xs font-semibold tracking-[0.3em] text-[#9b2335] uppercase">Made for you</p>
            <h1 className="font-display text-5xl leading-[1.05] sm:text-6xl">
              Short on time? <em className="text-[#9b2335]">We&apos;ll make it.</em>
            </h1>
            <p className="text-lg text-stone-700">
              Send the details as you have them. A designer puts together your invitation, in your language, and you approve it on WhatsApp.
            </p>
            <p className="text-2xl font-semibold">
              {inr(DONE_FOR_YOU.price)} <span className="text-sm font-normal text-stone-500">including GST, paid after we confirm</span>
            </p>
          </header>

          <ol className="flex flex-col gap-4">
            {STEPS.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className="flex gap-4">
                <span className="relative flex size-10 shrink-0 items-center justify-center rounded-full bg-white text-[#9b2335] ring-1 ring-stone-900/10">
                  <Icon className="size-5" aria-hidden />
                  <span className="sr-only">Step {i + 1}</span>
                </span>
                <div>
                  <p className="font-medium">{title}</p>
                  <p className="text-sm text-stone-600">{text}</p>
                </div>
              </li>
            ))}
          </ol>

          <section aria-labelledby="included" className="rounded-3xl bg-white/70 p-5 ring-1 ring-stone-900/5">
            <h2 id="included" className="mb-3 font-medium">
              Included
            </h2>
            <ul className="grid gap-2 sm:grid-cols-2">
              {INCLUDED.map((x) => (
                <li key={x} className="flex items-start gap-2 text-sm text-stone-700">
                  <Check className="mt-0.5 size-4 shrink-0 text-emerald-700" aria-hidden /> {x}
                </li>
              ))}
            </ul>
          </section>
        </div>

        <DoneForYouForm templates={listTemplates().map((t) => ({ id: t.id, name: t.name }))} firstDraftDays={DONE_FOR_YOU.firstDraftDays} />
      </main>
    </div>
  );
}
