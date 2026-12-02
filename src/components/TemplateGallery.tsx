"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Baby,
  Briefcase,
  Cake,
  FileText,
  Film,
  Flame,
  Gem,
  Heart,
  HeartHandshake,
  House,
  LayoutGrid,
  PartyPopper,
  Search,
  Sparkles,
  Store,
  X,
  type LucideIcon,
} from "lucide-react";
import { PriceTag } from "@/components/commerce/PriceTag";
import { StartButton } from "@/components/start/StartModal";
import { useReducedMotion } from "@/lib/hooks/useReducedMotion";
import { OCCASION_IDS, OCCASIONS, type OccasionId } from "@/remotion/occasions";
import type { Template } from "@/remotion/schema";

const LivePreview = dynamic(() => import("./home/LivePreview"), {
  ssr: false,
  loading: () => <div className="aspect-[9/16] w-full animate-pulse bg-stone-200" />,
});

type Format = "all" | "video" | "pdf";

const OCCASION_ICONS: Record<OccasionId, LucideIcon> = {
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

/** Short tile labels; the dropdowns elsewhere use the full names. */
const SHORT: Record<OccasionId, string> = {
  wedding: "Wedding",
  engagement: "Engagement",
  birthday: "Birthday",
  baby: "Baby & kids",
  housewarming: "Griha Pravesh",
  inauguration: "Opening",
  religious: "Puja",
  anniversary: "Anniversary",
  farewell: "Farewell",
  festival: "Festivals",
  party: "Get-together",
};

function FormatToggle({ value, onChange }: { value: Format; onChange: (f: Format) => void }) {
  const items: [Format, string, LucideIcon][] = [
    ["all", "All", LayoutGrid],
    ["video", "Video", Film],
    ["pdf", "PDF", FileText],
  ];
  return (
    <div role="radiogroup" aria-label="Format" className="inline-flex rounded-full bg-stone-900/5 p-1">
      {items.map(([v, label, Icon]) => (
        <button
          key={v}
          role="radio"
          aria-checked={value === v}
          onClick={() => onChange(v)}
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm transition-all ${
            value === v ? "bg-white text-stone-900 shadow-sm" : "text-stone-500 hover:text-stone-900"
          }`}
        >
          <Icon className="size-3.5" />
          {label}
        </button>
      ))}
    </div>
  );
}

function TemplateCard({ template, format, occasion, href }: { template: Template; format: Format; occasion?: OccasionId; href: (f: "video" | "pdf") => string }) {
  const [hover, setHover] = useState(false);
  const reduced = useReducedMotion();
  const primary: "video" | "pdf" = format === "pdf" || !template.formats.includes("video") ? "pdf" : "video";
  const occ = occasion ?? template.occasions[0];
  return (
    <article className="group flex flex-col gap-3" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
      <div className="relative overflow-hidden rounded-3xl bg-stone-200 shadow-[0_10px_30px_-12px_rgba(60,30,10,0.35)] ring-1 ring-black/5 transition-all duration-500 group-hover:-translate-y-1.5 group-hover:shadow-[0_30px_60px_-20px_rgba(60,30,10,0.45)]">
        {/* Plays on hover; a still otherwise */}
        <LivePreview template={template} occasion={occ} playing={hover && !reduced && primary === "video"} />

        <div className="pointer-events-none absolute inset-x-0 top-0 flex gap-1.5 p-3">
          {template.formats.map((f) => (
            <span key={f} className="rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-stone-700 uppercase backdrop-blur">
              {f === "pdf" ? "PDF" : "Video"}
            </span>
          ))}
        </div>

        {/* Actions slide up on hover (always visible on touch screens) */}
        <div className="absolute inset-x-0 bottom-0 flex translate-y-0 flex-col gap-2 bg-gradient-to-t from-black/70 via-black/30 to-transparent p-3 pt-16 opacity-100 transition-all duration-300 sm:translate-y-3 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100">
          {template.formats.includes("video") && (
            <Link
              href={href("video")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium transition ${
                primary === "video" ? "bg-white text-stone-900 hover:bg-amber-50" : "bg-white/15 text-white ring-1 ring-white/40 backdrop-blur hover:bg-white/25"
              }`}
            >
              <Film className="size-4" /> Customize video
            </Link>
          )}
          {template.formats.includes("pdf") && (
            <Link
              href={href("pdf")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium transition ${
                primary === "pdf" ? "bg-white text-stone-900 hover:bg-amber-50" : "bg-white/15 text-white ring-1 ring-white/40 backdrop-blur hover:bg-white/25"
              }`}
            >
              <FileText className="size-4" /> Customize PDF
            </Link>
          )}
        </div>
      </div>
      <div className="px-1">
        <h3 className="font-display text-xl leading-tight text-stone-900">{template.name}</h3>
        <p className="mt-0.5 truncate text-xs text-stone-600">{template.occasions.slice(0, 3).map((o) => SHORT[o]).join(" · ")}</p>
        <p className="mt-1 flex flex-wrap items-baseline gap-x-1 text-xs text-stone-700">
          {template.formats.includes("video") ? (
            <>
              Video <PriceTag templateId={template.id} item="video" />
            </>
          ) : (
            <>
              PDF <PriceTag templateId={template.id} item="pdf" />
            </>
          )}
          <span className="text-stone-400">·</span> Free preview
        </p>
      </div>
    </article>
  );
}

/** Browse templates by format (video or PDF), occasion and name. */
export function TemplateGallery({ templates }: { templates: Template[] }) {
  const [format, setFormat] = useState<Format>("all");
  const [occasion, setOccasion] = useState<OccasionId | "all">("all");
  const [query, setQuery] = useState("");

  const shown = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return templates.filter((t) => {
      if (format !== "all" && !t.formats.includes(format)) return false;
      if (occasion !== "all" && !t.occasions.includes(occasion)) return false;
      const hay = `${t.name} ${t.description} ${t.occasions.map((o) => OCCASIONS[o].label).join(" ")}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    });
  }, [templates, format, occasion, query]);

  const href = (t: Template) => (f: "video" | "pdf") => {
    const q = new URLSearchParams({ format: f });
    if (occasion !== "all") q.set("occasion", occasion);
    return `/editor/${t.id}?${q}`;
  };

  const filtered = format !== "all" || occasion !== "all" || query !== "";

  return (
    <section id="templates" className="scroll-mt-20">
      <div className="mb-8 flex flex-col items-center gap-2 text-center">
        <p className="text-xs font-semibold tracking-[0.3em] text-[#9b2335] uppercase">Templates</p>
        <h2 className="font-display text-4xl text-stone-900 sm:text-5xl">Find the one that feels right</h2>
        <p className="max-w-lg text-stone-600">Every design works in 12 languages. Hover a card to see it move, or{" "}
          <StartButton className="font-medium text-stone-900 underline underline-offset-4">start with your names</StartButton>.</p>
      </div>

      {/* Filter bar */}
      <div className="sticky top-16 z-30 -mx-5 mb-6 border-y border-stone-900/5 bg-[#fbf7f1]/85 px-5 py-3 backdrop-blur-xl sm:mx-0 sm:rounded-2xl sm:border sm:shadow-[0_8px_30px_-15px_rgba(60,30,10,0.25)]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <FormatToggle value={format} onChange={setFormat} />
          <label className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-stone-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search templates"
              aria-label="Search templates"
              className="h-10 w-full rounded-full bg-white pr-4 pl-10 text-sm ring-1 ring-stone-900/10 outline-none placeholder:text-stone-400 focus:ring-2 focus:ring-[#b8860b]/50"
            />
          </label>
          <div className="flex items-center gap-3 text-sm text-stone-500">
            <span className="tabular-nums">
              {shown.length} {shown.length === 1 ? "design" : "designs"}
            </span>
            {filtered && (
              <button
                onClick={() => {
                  setFormat("all");
                  setOccasion("all");
                  setQuery("");
                }}
                className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-stone-600 hover:bg-stone-900/5 hover:text-stone-900"
              >
                <X className="size-3.5" /> Clear
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Occasion tiles */}
      <div className="relative mb-10">
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-[#fbf7f1] to-transparent" />
        <div className="flex gap-3 overflow-x-auto pr-12 pb-2 [scrollbar-width:none]" role="radiogroup" aria-label="Occasion">
          {(["all", ...OCCASION_IDS] as const).map((o) => {
            const Icon = o === "all" ? LayoutGrid : OCCASION_ICONS[o];
            const active = occasion === o;
            const count = o === "all" ? templates.length : templates.filter((t) => t.occasions.includes(o)).length;
            return (
              <button
                key={o}
                role="radio"
                aria-checked={active}
                onClick={() => setOccasion(o)}
                className={`group/tile flex w-[104px] shrink-0 flex-col items-center gap-2 rounded-2xl px-2 py-3 transition-all ${
                  active ? "bg-white shadow-[0_8px_24px_-12px_rgba(60,30,10,0.4)] ring-1 ring-[#b8860b]/40" : "hover:bg-white/60"
                }`}
              >
                <span
                  className={`flex size-12 items-center justify-center rounded-full transition-colors ${
                    active ? "bg-gradient-to-br from-[#9b2335] to-[#6b1020] text-amber-100" : "bg-white text-stone-600 ring-1 ring-stone-900/10 group-hover/tile:text-[#9b2335]"
                  }`}
                >
                  <Icon className="size-5" strokeWidth={1.75} />
                </span>
                <span className={`text-center text-xs leading-tight ${active ? "font-semibold text-stone-900" : "text-stone-600"}`}>{o === "all" ? "All" : SHORT[o]}</span>
                <span className="text-[10px] text-stone-400 tabular-nums">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 lg:grid-cols-4">
        {shown.map((t) => (
          <TemplateCard key={`${t.id}-${occasion}`} template={t} format={format} occasion={occasion === "all" ? undefined : occasion} href={href(t)} />
        ))}
      </div>

      {shown.length === 0 && (
        <div className="mx-auto flex max-w-md flex-col items-center gap-3 rounded-3xl bg-white/70 p-10 text-center ring-1 ring-stone-900/5">
          <Sparkles className="size-6 text-[#b8860b]" />
          <p className="font-display text-2xl text-stone-900">Nothing here yet</p>
          <p className="text-sm text-stone-500">No template matches these filters. Ivory Elegance suits every occasion.</p>
          <button
            onClick={() => {
              setFormat("all");
              setOccasion("all");
              setQuery("");
            }}
            className="mt-1 rounded-full bg-stone-900 px-4 py-2 text-sm text-white hover:bg-stone-800"
          >
            Show all templates
          </button>
        </div>
      )}
    </section>
  );
}
