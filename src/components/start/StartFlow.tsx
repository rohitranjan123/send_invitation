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
  Globe,
  PenTool,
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
import { lowestPrice } from "@/lib/commerce/prices";
import { DONE_FOR_YOU } from "@/lib/commerce/config";
import { FEATURES } from "@/lib/settings/live";
import { PriceTag, useClock } from "@/components/commerce/PriceTag";
import { DoneForYouForm } from "@/components/service/DoneForYouForm";
import { track } from "@/lib/growth/client";
import { defaultProject, withOccasion } from "@/remotion/build";
import { LANGUAGE_CODES, LANGUAGES, type LanguageCode } from "@/remotion/i18n";
import { OCCASION_IDS, OCCASIONS, type OccasionId } from "@/remotion/occasions";
import type { Template } from "@/remotion/schema";
import type { CatalogItem } from "@/lib/catalog/shared";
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

type Step = 0 | 1 | 2 | 3;
export type StartFormat = "video" | "pdf" | "website";
type Format = StartFormat;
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

/** What a link or button can preset when it opens the start window. */
export type StartPreset = { format?: StartFormat; occasion?: OccasionId; language?: LanguageCode; templateId?: string; custom?: boolean };

const KINDS: { id: StartFormat | "custom"; title: string; text: string; icon: LucideIcon }[] = [
  { id: "video", title: "Video invite", text: "Animated, with music. Perfect for WhatsApp.", icon: Film },
  { id: "pdf", title: "PDF card", text: "Elegant pages, print-ready or for sharing.", icon: FileText },
  { id: "website", title: "Website invite", text: "Opening doors, scroll effects, guest replies and maps.", icon: Globe },
  { id: "custom", title: "Made for you", text: "Tell us what you want; our designers make it.", icon: PenTool },
];

/**
 * Guided start, shown in a window: what to make → what are you celebrating
 * → names and date → real designs with your names. No sign-up; the aim is a
 * personal preview in under a minute, then the editor.
 */
/** Full designs (layouts included) for the ones on screen, loaded as needed. */
const fullCache = new Map<string, Promise<Template | null>>();
function loadFull(id: string) {
  if (!fullCache.has(id)) fullCache.set(id, fetch(`/api/templates/${id}`).then((r) => (r.ok ? r.json() : null)));
  return fullCache.get(id)!;
}
function useFull(ids: string[]) {
  const [full, setFull] = useState<Record<string, Template>>({});
  const key = ids.join(",");
  useEffect(() => {
    let live = true;
    for (const id of key.split(",").filter(Boolean))
      loadFull(id).then((t) => {
        if (live && t) setFull((f) => (f[id] ? f : { ...f, [id]: t }));
      });
    return () => {
      live = false;
    };
  }, [key]);
  return full;
}

export function StartFlow({ catalog: templates, preset = {}, onNavigate }: { catalog: CatalogItem[]; preset?: StartPreset; onNavigate?: () => void }) {
  const router = useRouter();
  const chosenFromPreset = templates.find((t) => t.id === preset.templateId) ?? null;
  const firstOccasion = preset.occasion ?? chosenFromPreset?.occasions[0] ?? null;
  const [format, setFormat] = useState<Format>(preset.format ?? "video");
  const [custom, setCustom] = useState(!!preset.custom);
  const [step, setStep] = useState<Step>(preset.custom ? 0 : preset.format || chosenFromPreset ? (firstOccasion ? 2 : 1) : 0);
  const [occasion, setOccasion] = useState<OccasionId | null>(firstOccasion);
  const [language, setLanguage] = useState<LanguageCode>(preset.language ?? "en");
  const [name1, setName1] = useState("");
  const [name2, setName2] = useState("");
  const [date, setDate] = useState("");
  const [showAll, setShowAll] = useState(false);
  const chosen = chosenFromPreset;
  const heading = useRef<HTMLHeadingElement>(null);
  const now = useClock();

  // Move focus to the new step's heading, for keyboard and screen-reader users.
  useEffect(() => {
    heading.current?.focus();
  }, [step, custom]);

  const o = occasion ? OCCASIONS[occasion] : null;
  const fields = occasion ? globalFields(occasion) : [];
  const supports = (t: CatalogItem, f: Format) => t.formats.includes(f);
  const designs = useMemo(
    () => (occasion ? [...templates.filter((t) => t.occasions[0] === occasion), ...templates.filter((t) => t.occasions[0] !== occasion && t.occasions.includes(occasion))] : []).slice(0, 6),
    [templates, occasion],
  );
  const fallbackDesigns = useMemo(() => (designs.length ? designs : templates.slice(0, 6)), [designs, templates]);

  // The designs on the last step, loaded in full only when that step shows.
  const designList = fallbackDesigns.filter((t) => supports(t, format));
  const shown = showAll ? designList : designList.slice(0, FIRST_DESIGNS);
  const full = useFull(step === 3 ? shown.map((t) => t.id) : []);

  const open = async (item: CatalogItem, f: Format) => {
    if (!occasion) return;
    track("design_chosen", { templateId: item.id, format: f, occasion });
    const t = await loadFull(item.id);
    if (!t) return;
    const project = projectFor(t, occasion, language, name1, name2, date);
    try {
      localStorage.setItem(`invite-draft:${t.id}:${f}`, JSON.stringify(project));
    } catch {
      // The editor falls back to sample text
    }
    onNavigate?.();
    router.push(`/editor/${t.id}?format=${f}&occasion=${occasion}&quick=1`);
  };

  const steps = ["What", "Occasion", "Your details", "Pick a design"];
  const H = "font-display text-3xl text-stone-900 outline-none sm:text-4xl";

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      {/* Progress */}
      {!custom && (
        <ol className="flex items-center justify-center gap-2 text-sm" aria-label="Progress">
          {steps.map((label, i) => {
            const n = i as Step;
            const done = n < step;
            const current = n === step;
            return (
              <li key={label} className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!done}
                  onClick={() => setStep(n)}
                  aria-current={current ? "step" : undefined}
                  aria-label={`Step ${i + 1}: ${label}`}
                  className={`flex size-7 items-center justify-center rounded-full text-xs font-semibold ${
                    current ? "bg-[#7a1230] text-white" : done ? "bg-emerald-700 text-white hover:bg-emerald-800" : "bg-stone-200 text-stone-600"
                  }`}
                >
                  {done ? <Check className="size-3.5" aria-hidden /> : i + 1}
                </button>
                <span className={current ? "font-medium text-stone-900" : "hidden text-stone-500 sm:inline"}>{label}</span>
                {i < steps.length - 1 && <span className="mx-1 h-px w-6 bg-stone-300 sm:w-10" aria-hidden />}
              </li>
            );
          })}
        </ol>
      )}

      {step === 0 && !custom && (
        <section className="flex flex-col items-center gap-6 text-center">
          <div className="flex flex-col gap-1.5">
            <h2 ref={heading} tabIndex={-1} className={H}>
              What would you like to make?
            </h2>
            <p className="text-stone-500">Free to try with your own names. Pay only when you download.</p>
          </div>
          <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2" role="list">
            {KINDS.filter((k) => (k.id === "website" ? FEATURES.websiteInvites : k.id === "custom" ? FEATURES.madeForYou : true)).map(({ id, title, text, icon: Icon }) => (
              <button
                key={id}
                role="listitem"
                onClick={() => {
                  if (id === "custom") return setCustom(true);
                  setFormat(id);
                  setStep(occasion ? 2 : 1);
                }}
                className="group flex items-start gap-4 rounded-2xl bg-white p-5 text-left ring-1 ring-stone-900/10 transition hover:-translate-y-0.5 hover:shadow-[0_12px_30px_-15px_rgba(60,30,10,0.4)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b8860b]"
              >
                <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-[#fbf7f1] text-[#9b2335] ring-1 ring-stone-900/5 transition group-hover:bg-[#9b2335] group-hover:text-amber-50">
                  <Icon className="size-5" strokeWidth={1.75} aria-hidden />
                </span>
                <span className="flex flex-col gap-0.5">
                  <span className="font-medium text-stone-900">{title}</span>
                  <span className="text-sm text-stone-600">{text}</span>
                  <span className="mt-1 text-sm text-stone-800">
                    {id === "custom" ? `${inr(DONE_FOR_YOU.price)}, first draft in ${DONE_FOR_YOU.firstDraftDays} days` : now === null ? "\u00a0" : `from ${inr(lowestPrice(id, templates.filter((t) => t.formats.includes(id)).map((t) => t.id), now))}`}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {custom && (
        <section className="flex flex-col gap-4">
          <button onClick={() => setCustom(false)} className="inline-flex items-center gap-1.5 self-start text-sm text-stone-600 hover:text-stone-900">
            <ArrowLeft className="size-4" aria-hidden /> Back
          </button>
          <div className="flex flex-col gap-1.5 text-center">
            <h2 ref={heading} tabIndex={-1} className={H}>
              Made for you
            </h2>
            <p className="text-stone-500">
              Send the details and photos; a designer makes it in your language. {inr(DONE_FOR_YOU.price)} including GST, first draft in {DONE_FOR_YOU.firstDraftDays} days, paid after we confirm.
            </p>
          </div>
          <DoneForYouForm templates={templates.map((t) => ({ id: t.id, name: t.name }))} firstDraftDays={DONE_FOR_YOU.firstDraftDays} />
        </section>
      )}

      {step === 1 && !custom && (
        <section className="flex flex-col items-center gap-6 text-center">
          <div className="flex flex-col gap-1.5">
            <h2 ref={heading} tabIndex={-1} className={H}>
              What are you celebrating?
            </h2>
            <p className="text-stone-500">Pick one and you&apos;ll see your own invite in under a minute.</p>
          </div>
          <label className="-mt-2 flex items-center gap-2 text-sm text-stone-600">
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
          <div className="grid w-full grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" role="radiogroup" aria-label="Occasion">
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
                  className={`group flex flex-col items-center gap-2 rounded-2xl bg-white p-4 ring-1 transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b8860b] ${
                    active ? "ring-2 ring-[#7a1230]" : "ring-stone-900/10 hover:-translate-y-0.5 hover:shadow-[0_12px_30px_-15px_rgba(60,30,10,0.4)]"
                  }`}
                >
                  <span className="flex size-11 items-center justify-center rounded-full bg-[#fbf7f1] text-[#9b2335] ring-1 ring-stone-900/5 transition group-hover:bg-[#9b2335] group-hover:text-amber-50">
                    <Icon className="size-5" strokeWidth={1.75} aria-hidden />
                  </span>
                  <span className="text-sm font-medium text-stone-900">{OCCASIONS[id].label}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {step === 2 && o && !custom && (
        <section className="mx-auto flex w-full max-w-xl flex-col gap-5">
          <div className="flex flex-col gap-1.5 text-center">
            <h2 ref={heading} tabIndex={-1} className={H}>
              Whose {o.label.toLowerCase()} is it?
            </h2>
            <p className="text-stone-500">Just the essentials. You can change everything later.</p>
          </div>
          <form
            className="flex flex-col gap-4 rounded-3xl bg-white p-6 ring-1 ring-stone-900/10"
            onSubmit={(e) => {
              e.preventDefault();
              track("start_details", { occasion: o.id });
              if (chosen) return open(chosen, supports(chosen, format) ? format : chosen.formats[0]);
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
            <div className="mt-1 flex items-center gap-3">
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

      {step === 3 && occasion && !custom && (
        <section className="flex flex-col gap-6">
          <div className="flex flex-col items-center gap-3 text-center">
            <h2 ref={heading} tabIndex={-1} className={H}>
              Your invite is ready. Pick the look.
            </h2>
            <p className="max-w-lg text-stone-500">Each one already has your names. Free to edit and preview; you pay only when you download, GST included.</p>
            <div role="radiogroup" aria-label="Format" className="inline-flex flex-wrap justify-center rounded-full bg-white p-1 ring-1 ring-stone-900/10">
              {(
                [
                  ["video", "Video", Film],
                  ["pdf", "PDF card", FileText],
                  ["website", "Website", Globe],
                ] as const
              ).filter(([id]) => id !== "website" || FEATURES.websiteInvites).map(([id, label, Icon]) => (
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
            const list = designList;
            return (
              <>
                <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
                  {shown.map((t, i) => (
                    <article key={`${t.id}-${format}`} className="flex flex-col gap-3">
                      <div className={`overflow-hidden bg-black shadow-[0_24px_50px_-20px_rgba(60,30,10,0.5)] ${format === "pdf" ? "rounded-md ring-1 ring-black/10" : "rounded-[28px] ring-[6px] ring-stone-900"}`}>
                        {full[t.id] ? (
                          <Preview template={full[t.id]} project={projectFor(full[t.id], occasion, language, name1, name2, date)} still={format !== "video"} />
                        ) : (
                          <div className={`w-full animate-pulse bg-stone-200 ${format === "pdf" ? "aspect-[5/7]" : "aspect-[9/16]"}`} />
                        )}
                      </div>
                      <div className="flex items-baseline justify-between gap-2 px-1">
                        <h3 className="font-display text-2xl text-stone-900">{t.name}</h3>
                        {i === 0 && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">Our pick for you</span>}
                      </div>
                      <p className="px-1 text-sm text-stone-700">
                        <PriceTag templateId={t.id} item={format} showEnds />
                      </p>
                      <button
                        onClick={() => open(t, format)}
                        className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-gradient-to-br from-[#9b2335] to-[#6b1020] px-5 font-medium text-amber-50 shadow-[0_12px_30px_-12px_rgba(107,16,32,0.7)] transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b8860b]"
                      >
                        Choose this design <ArrowRight className="size-4" aria-hidden />
                      </button>
                    </article>
                  ))}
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
            Want to see everything?{" "}
            <Link href={`/templates?format=${format}${occasion ? `&occasion=${occasion}` : ""}`} onClick={onNavigate} className="font-medium text-stone-800 underline underline-offset-4">
              Browse all templates
            </Link>
          </p>
        </section>
      )}
    </div>
  );
}
