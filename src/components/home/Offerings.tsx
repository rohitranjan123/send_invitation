import { Check, FileText, Film, Gift, Globe, MapPin, PenTool, Sparkles } from "lucide-react";
import { DONE_FOR_YOU, LIMITS } from "@/lib/commerce/config";
import { StartButton } from "@/components/start/StartModal";
import { FEATURES } from "@/lib/settings/live";
import { ensureSettings } from "@/lib/settings/store";

const OFFERS = [
  {
    icon: Film,
    format: "video" as const,
    title: "Video invite",
    text: "An animated film of your invitation with music, made for WhatsApp and Instagram.",
    points: ["HD and WhatsApp-size files", "Your music, trimmed and faded", "Guest-name versions for VIPs"],
  },
  {
    icon: FileText,
    format: "pdf" as const,
    title: "PDF card",
    text: "Elegant pages for every function, to share on phones or print at any size.",
    points: ["Print-ready and image PDF", "Fonts embedded, text stays sharp", "One page per function"],
  },
  {
    icon: Globe,
    format: "website" as const,
    title: "Website invite",
    text: "A link guests open like an envelope: doors swing open, the page moves as they scroll.",
    points: ["Scratch-to-reveal date, countdown, music", "Guests reply coming or not; you see the list", "Maps, calendar, photo album"],
  },
];

const EXTRAS = [
  { icon: Sparkles, title: "Event pack", text: "The video and the website invite of a design together, for every function, with the map QR included. The best value for a wedding." },
  { icon: MapPin, title: "Map location and QR code", text: "A scannable code on every function that opens Google Maps to the venue, plus print-ready QR images." },
  { icon: Gift, title: `${LIMITS.freeEdits} rounds of changes`, text: "Included with every purchase: fix a spelling, move a date, swap a photo and download again." },
  { icon: PenTool, title: "Made for you", text: `Too busy? Our designers make it in your language, first draft in ${DONE_FOR_YOU.firstDraftDays} days.` },
];

/** What customers can get. Each design shows its own price, so this section shows what's included, not prices. */
export function Offerings() {
  ensureSettings();
  const offers = OFFERS.filter((o) => o.format !== "website" || FEATURES.websiteInvites);
  const extras = EXTRAS.filter((e) => (e.title === "Map location and QR code" ? FEATURES.mapQr : e.title === "Made for you" ? FEATURES.madeForYou : true));
  return (
    <section id="offer" aria-labelledby="offer-title" className="scroll-mt-20 border-t border-stone-900/5">
      <div className="mx-auto max-w-7xl px-5 py-20">
        <div className="mb-12 flex flex-col items-center gap-2 text-center">
          <p className="text-xs font-semibold tracking-[0.3em] text-[#9b2335] uppercase">What you get</p>
          <h2 id="offer-title" className="font-display text-4xl text-stone-900 sm:text-5xl">
            Three ways to invite. One design.
          </h2>
          <p className="max-w-xl text-stone-600">Video designs also work as a website invite; PDF cards are their own designs, made for print and sharing. Try everything free; each design shows its price, with GST included.</p>
        </div>
        <ul className={`grid gap-5 ${offers.length === 3 ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
          {offers.map(({ icon: Icon, format, title, text, points }) => (
            <li key={title} className="group flex flex-col gap-4 rounded-3xl bg-white p-7 ring-1 ring-stone-900/10 transition hover:-translate-y-1 hover:shadow-[0_30px_60px_-30px_rgba(60,30,10,0.5)]">
              <span className="flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#9b2335] to-[#6b1020] text-amber-50">
                <Icon className="size-6" strokeWidth={1.6} aria-hidden />
              </span>
              <h3 className="font-display text-3xl text-stone-900">{title}</h3>
              <p className="text-stone-600">{text}</p>
              <ul className="flex flex-col gap-2 text-sm">
                {points.map((p) => (
                  <li key={p} className="flex items-start gap-2">
                    <Check className="mt-0.5 size-4 shrink-0 text-emerald-700" aria-hidden /> {p}
                  </li>
                ))}
              </ul>
              <StartButton
                preset={{ format }}
                className="mt-auto inline-flex h-11 items-center justify-center rounded-full bg-stone-900 text-sm font-medium text-white transition hover:bg-stone-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b8860b]"
              >
                Make a {title.toLowerCase()}
              </StartButton>
            </li>
          ))}
        </ul>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {extras.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex flex-col gap-2 rounded-2xl bg-[#fbf7f1] p-5 ring-1 ring-stone-900/5">
              <Icon className="size-5 text-[#9b2335]" strokeWidth={1.75} aria-hidden />
              <h3 className="font-medium text-stone-900">{title}</h3>
              <p className="text-sm text-stone-600">{text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
