"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Baby,
  Briefcase,
  Cake,
  Check,
  FileText,
  Film,
  Flame,
  Gem,
  Heart,
  HeartHandshake,
  House,
  PartyPopper,
  Sparkles,
  Store,
  type LucideIcon,
} from "lucide-react";
import { inr } from "@/lib/commerce/config";
import { pricesFor } from "@/lib/commerce/prices";
import { track } from "@/lib/growth/client";
import { defaultProject, withOccasion } from "@/remotion/build";
import { LANGUAGE_CODES, LANGUAGES, type LanguageCode } from "@/remotion/i18n";
import { OCCASION_IDS, OCCASIONS, type OccasionId } from "@/remotion/occasions";
import type { Template } from "@/remotion/schema";
import { globalFields, type Project } from "@/remotion/slides";

const Preview = dynamic(() => import("./StartPreview"), {
  ssr: false,
  loading: () => <div className="aspect-[9/16] w-full animate-pulse bg-stone-200" />,
});

const ICONS: Record<OccasionId, LucideIcon> = {
  wedding: Heart,
  engagement: Gem,
  birthday: Cake,
  baby: Baby,
  housewarming: House,
  inauguration: Store,
  religious: Flame,
  anniversary: HeartHandshake,
  farewell: Briefcase,
  festival: Sparkles,
  party: PartyPopper,
};

type Step = 1 | 2 | 3;
type Format = "video" | "pdf";
/** Designs shown at first: few enough to decide quickly. */
const FIRST_DESIGNS = 3;

/** Build the invite a visitor described, for one template. */
function projectFor(t: Template, occasion: OccasionId, language: LanguageCode, name1: string, name2: string, date: string): Project {
  const base = withOccasion(defaultProject(t, occasion), occasion);
  return {
    ...base,
    language,
    globals: { ...(name1 ? { name1 } : {}), ...(name2 ? { name2 } : {}) },
    slides: base.slides.map((s) => (date && (s.type === "event" || s.type === "saveTheDate") ? { ...s, values: { ...s.values, date } } : s)),
  };
}

/**
 * Guided start: what are you celebrating → names and date → see real designs
 * playing with your names. No sign-up; the aim is a personal preview in
 * under a minute.
 */
export function StartFlow({ templates }: { templates: Template[] }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>(1);
  const [occasion, setOccasion] = useState<OccasionId | null>(null);
  const [language, setLanguage] = useState<LanguageCode>("en");
  const [name1, setName1] = useState("");
  const [name2, setName2] = useState("");
  const [date, setDate] = useState("");
  const [format, setFormat] = useState<Format>("video");
  const [showAll, setShowAll] = useState(false);
  // A marketing link can name the design (?t=rang-mahal): then details go straight to it.
  const [chosen, setChosen] = useState<Template | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  // Links skip what they already answer, e.g. from ads, WhatsApp shares or reminders:
  //   /start?occasion=wedding&format=video&lang=hi&t=rang-mahal&utm_source=instagram
  /* eslint-disable react-hooks/set-state-in-effect -- the query only exists in the browser */
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const occ = q.get("occasion");
    const lang = q.get("lang");
    const fmt = q.get("format");
    const t = templates.find((x) => x.id === q.get("t"));
    if (lang && (LANGUAGE_CODES as readonly string[]).includes(lang)) setLanguage(lang as LanguageCode);
    if (fmt === "video" || fmt === "pdf") setFormat(fmt);
    if (t) setChosen(t);
    const occasionFromLink = occ && (OCCASION_IDS as readonly string[]).includes(occ) ? (occ as OccasionId) : t ? t.occasions[0] : null;
    if (occasionFromLink) {
      setOccasion(occasionFromLink);
      setStep(2);
    }
    const source = q.get("utm_source") ?? q.get("src");
    if (source || occasionFromLink) track("start_landing", { source: (source ?? "link").slice(0, 40), occasion: occasionFromLink ?? "", template: t?.id ?? "" });
  }, [templates]);
  /* eslint-enable react-hooks/set-state-in-effect */

  // Move focus to the new step's heading, for keyboard and screen-reader users.
  useEffect(() => {
    heading.current?.focus();
  }, [step]);

  const o = occasion ? OCCASIONS[occasion] : null;
  const fields = occasion ? globalFields(occasion) : [];
  const designs = useMemo(
    () => (occasion ? [...templates.filter((t) => t.occasions[0] === occasion), ...templates.filter((t) => t.occasions[0] !== occasion && t.occasions.includes(occasion))] : []).slice(0, 6),
    [templates, occasion],
  );
  const fallbackDesigns = useMemo(() => (designs.length ? designs : templates.slice(0, 6)), [designs, templates]);

  const open = (t: Template, format: Format) => {
    if (!occasion) return;
    track("design_chosen", { templateId: t.id, format, occasion });
    const project = projectFor(t, occasion, language, name1, name2, date);
    try {
      localStorage.setItem(`invite-draft:${t.id}:${format}`, JSON.stringify(project));
    } catch {
      // The editor falls back to sample text
    }
    router.push(`/editor/${t.id}?format=${format}&occasion=${occasion}&quick=1`);
  };

  const steps = ["Occasion", "Your details", "Pick a design"];

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-5 py-10">
      {/* Progress */}
      <ol className="flex items-center justify-center gap-2 text-sm" aria-label="Progress">
        {steps.map((label, i) => {
          const n = (i + 1) as Step;
          const done = n < step;
          const current = n === step;
          return (
            <li key={label} className="flex items-center gap-2">
              <span
                aria-current={current ? "step" : undefined}
                className={`flex size-7 items-center justify-center rounded-full text-xs font-semibold ${
                  current ? "bg-[#7a1230] text-white" : done ? "bg-emerald-700 text-white" : "bg-stone-200 text-stone-600"
                }`}
              >
                {done ? <Check className="size-3.5" aria-hidden /> : n}
              </span>
              <span className={current ? "font-medium text-stone-900" : "hidden text-stone-500 sm:inline"}>{label}</span>
              {i < steps.length - 1 && <span className="mx-1 h-px w-8 bg-stone-300 sm:w-14" aria-hidden />}
            </li>
          );
        })}
      </ol>

      {step === 1 && (
        <section className="flex flex-col items-center gap-8 text-center">
          <div className="flex flex-col gap-2">
            <h1 ref={heading} tabIndex={-1} className="font-display text-4xl text-stone-900 outline-none sm:text-5xl">
              What are you celebrating?
            </h1>
            <p className="text-stone-500">Pick one and you&apos;ll see your own invite in under a minute. No sign-up.</p>
          </div>
          <label className="-mt-4 flex items-center gap-2 text-sm text-stone-600">
            Invite language
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as LanguageCode)}
              className="h-9 rounded-full bg-white px-3 text-sm ring-1 ring-stone-900/10 outline-none focus-visible:ring-2 focus-visible:ring-[#b8860b]"
            >
              {LANGUAGE_CODES.map((c) => (
                <option key={c} value={c}>
                  {LANGUAGES[c].nativeName} · {LANGUAGES[c].name}
                </option>
              ))}
            </select>
          </label>
          <div className="grid w-full max-w-4xl grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" role="radiogroup" aria-label="Occasion">
            {OCCASION_IDS.map((id) => {
              const Icon = ICONS[id];
              const active = occasion === id;
              return (
                <button
                  key={id}
                  role="radio"
                  aria-checked={active}
                  onClick={() => {
                    setOccasion(id);
                    setStep(2);
                    track("start_occasion", { occasion: id, language });
                  }}
                  className={`group flex flex-col items-center gap-3 rounded-2xl bg-white p-5 ring-1 transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b8860b] ${
                    active ? "ring-2 ring-[#7a1230]" : "ring-stone-900/10 hover:-translate-y-0.5 hover:shadow-[0_12px_30px_-15px_rgba(60,30,10,0.4)]"
                  }`}
                >
                  <span className="flex size-12 items-center justify-center rounded-full bg-[#fbf7f1] text-[#9b2335] ring-1 ring-stone-900/5 transition group-hover:bg-[#9b2335] group-hover:text-amber-50">
                    <Icon className="size-5" strokeWidth={1.75} aria-hidden />
                  </span>
                  <span className="font-medium text-stone-900">{OCCASIONS[id].label}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {step === 2 && o && (
        <section className="mx-auto flex w-full max-w-xl flex-col gap-6">
          <div className="flex flex-col gap-2 text-center">
            <h1 ref={heading} tabIndex={-1} className="font-display text-4xl text-stone-900 outline-none sm:text-5xl">
              Whose {o.label.toLowerCase()} is it?
            </h1>
            <p className="text-stone-500">Just the essentials. You can change everything later.</p>
          </div>
          <form
            className="flex flex-col gap-4 rounded-3xl bg-white p-6 ring-1 ring-stone-900/10 sm:p-8"
            onSubmit={(e) => {
              e.preventDefault();
              track("start_details", { occasion: o.id });
              if (chosen) return open(chosen, chosen.formats.includes(format) ? format : chosen.formats[0]);
              setStep(3);
              track("start_previews", { occasion: o.id });
            }}
          >
            {fields.map((f, i) => (
              <label key={f.key} className="flex flex-col gap-1.5 text-sm font-medium text-stone-700">
                {f.label}
                {i === 1 && !o.couple && <span className="-mt-1 text-xs font-normal text-stone-500">Optional</span>}
                <input
                  dir={LANGUAGES[language].dir}
                  value={i === 0 ? name1 : name2}
                  onChange={(e) => (i === 0 ? setName1 : setName2)(e.target.value)}
                  maxLength={f.maxLength}
                  placeholder={f.default(language, o.events[0], o.id)}
                  required={i === 0 || o.couple}
                  className="h-12 rounded-xl bg-stone-50 px-4 text-base font-normal ring-1 ring-stone-900/10 outline-none placeholder:text-stone-400 focus:bg-white focus:ring-2 focus:ring-[#b8860b]"
                />
              </label>
            ))}
            <label className="flex flex-col gap-1.5 text-sm font-medium text-stone-700">
              Date of the {LANGUAGES.en.events[o.events[0]].toLowerCase()}
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="h-12 rounded-xl bg-stone-50 px-4 text-base font-normal ring-1 ring-stone-900/10 outline-none focus:bg-white focus:ring-2 focus:ring-[#b8860b]"
              />
            </label>
            <div className="mt-2 flex items-center gap-3">
              <button type="button" onClick={() => setStep(1)} className="inline-flex h-12 items-center gap-1.5 rounded-full px-4 text-stone-600 hover:bg-stone-100">
                <ArrowLeft className="size-4" aria-hidden /> Back
              </button>
              <button
                type="submit"
                className="ml-auto inline-flex h-12 items-center gap-2 rounded-full bg-gradient-to-br from-[#9b2335] to-[#6b1020] px-6 font-medium text-amber-50 shadow-[0_12px_30px_-12px_rgba(107,16,32,0.7)] transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b8860b]"
              >
                {chosen ? `See my ${chosen.name} invite` : "See my invites"} <ArrowRight className="size-4" aria-hidden />
              </button>
            </div>
          </form>
        </section>
      )}

      {step === 3 && occasion && (
        <section className="flex flex-col gap-8">
          <div className="flex flex-col items-center gap-3 text-center">
            <h1 ref={heading} tabIndex={-1} className="font-display text-4xl text-stone-900 outline-none sm:text-5xl">
              Your invite is ready. Pick the look.
            </h1>
            <p className="max-w-lg text-stone-500">Each one already has your names. Free to edit and preview; you pay only when you download, GST included.</p>
            <div role="radiogroup" aria-label="Format" className="inline-flex rounded-full bg-white p-1 ring-1 ring-stone-900/10">
              {(
                [
                  ["video", "Video invite", Film],
                  ["pdf", "PDF card", FileText],
                ] as const
              ).map(([id, label, Icon]) => (
                <button
                  key={id}
                  role="radio"
                  aria-checked={format === id}
                  onClick={() => setFormat(id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium transition ${format === id ? "bg-stone-900 text-white" : "text-stone-600 hover:text-stone-900"}`}
                >
                  <Icon className="size-4" aria-hidden /> {label}
                </button>
              ))}
            </div>
            <button onClick={() => setStep(2)} className="text-sm text-stone-600 underline-offset-4 hover:underline">
              Change names or date
            </button>
          </div>
          {(() => {
            const list = fallbackDesigns.filter((t) => t.formats.includes(format));
            const shown = showAll ? list : list.slice(0, FIRST_DESIGNS);
            return (
              <>
                <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
                  {shown.map((t, i) => {
                    const price = pricesFor(t.id)[format];
                    return (
                      <article key={`${t.id}-${format}`} className="flex flex-col gap-3">
                        <div className={`overflow-hidden bg-black shadow-[0_24px_50px_-20px_rgba(60,30,10,0.5)] ${format === "video" ? "rounded-[28px] ring-[6px] ring-stone-900" : "rounded-md ring-1 ring-black/10"}`}>
                          <Preview template={t} project={projectFor(t, occasion, language, name1, name2, date)} still={format === "pdf"} />
                        </div>
                        <div className="flex items-baseline justify-between gap-2 px-1">
                          <h2 className="font-display text-2xl text-stone-900">{t.name}</h2>
                          {i === 0 && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">Our pick for you</span>}
                        </div>
                        <button
                          onClick={() => open(t, format)}
                          className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-gradient-to-br from-[#9b2335] to-[#6b1020] px-5 font-medium text-amber-50 shadow-[0_12px_30px_-12px_rgba(107,16,32,0.7)] transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b8860b]"
                        >
                          Choose this design · {inr(price)}
                          <ArrowRight className="size-4" aria-hidden />
                        </button>
                      </article>
                    );
                  })}
                </div>
                {list.length > FIRST_DESIGNS && !showAll && (
                  <button onClick={() => setShowAll(true)} className="self-center rounded-full bg-white px-5 py-2.5 text-sm font-medium text-stone-800 ring-1 ring-stone-900/10 hover:bg-stone-50">
                    Show {list.length - FIRST_DESIGNS} more design{list.length - FIRST_DESIGNS === 1 ? "" : "s"}
                  </button>
                )}
              </>
            );
          })()}
          <p className="text-center text-sm text-stone-500">
            Want to see everything? <Link href="/#templates" className="font-medium text-stone-800 underline underline-offset-4">Browse all templates</Link>
          </p>
        </section>
      )}
    </div>
  );
}
