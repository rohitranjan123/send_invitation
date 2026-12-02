"use client";

import Link from "next/link";
import { Eye, FileText, Film, Globe, Heart } from "lucide-react";
import { BADGES, type CatalogItem, type Format } from "@/lib/catalog/shared";
import { OCCASIONS } from "@/remotion/occasions";
import { PriceTag } from "@/components/commerce/PriceTag";

const TRADITION: Record<string, string> = { hindu: "Hindu", muslim: "Muslim", sikh: "Sikh", christian: "Christian", jain: "Jain", general: "All faiths" };
const BADGE_STYLE: Record<string, string> = {
  featured: "bg-[#7a1230] text-amber-50",
  new: "bg-emerald-600 text-white",
  bestseller: "bg-amber-400 text-stone-900",
  premium: "bg-stone-900 text-amber-200",
};
const FORMAT_ICON = { video: Film, pdf: FileText, website: Globe };

/** The format a card opens in: the one being browsed, if the design has it. */
export const formatFor = (item: CatalogItem, format?: Format) => (format && item.formats.includes(format) ? format : item.formats[0]);

/** A design in the catalogue: poster, badges, price, likes; actions below the picture, not over it. */
export function TemplateCard({ item, format, likes, onPreview }: { item: CatalogItem; format?: Format; likes?: number; onPreview: (id: string, f: Format) => void }) {
  const f = formatFor(item, format);
  const occasion = OCCASIONS[item.occasions[0]]?.label ?? "";
  return (
    <article className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-[0_10px_30px_-20px_rgba(60,30,10,0.5)] ring-1 ring-stone-900/5">
      <button type="button" onClick={() => onPreview(item.id, f)} className="group relative block aspect-[5/7] overflow-hidden bg-stone-100" aria-label={`Preview ${item.name}`}>
        {item.poster ? (
          // eslint-disable-next-line @next/next/no-img-element -- static poster, lazy loaded
          <img src={item.poster} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-[1.03]" />
        ) : (
          <span className="flex h-full items-center justify-center text-sm text-stone-400">{item.name}</span>
        )}
        <span className="absolute top-2 left-2 flex flex-col items-start gap-1">
          {item.badges.slice(0, 2).map((b) => (
            <span key={b} className={`rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase ${BADGE_STYLE[b]}`}>
              {BADGES[b]}
            </span>
          ))}
        </span>
        <span className="absolute bottom-2 left-2 flex flex-wrap gap-1">
          {item.formats.map((x) => {
            const Icon = FORMAT_ICON[x];
            return (
              <span key={x} className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-stone-800 uppercase shadow-sm">
                <Icon className="size-3" aria-hidden /> {x === "pdf" ? `PDF · ${item.pages} pages` : x}
              </span>
            );
          })}
        </span>
      </button>
      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display text-xl leading-tight text-stone-900">{item.name}</h3>
          <span className="mt-0.5 inline-flex shrink-0 items-center gap-1 text-xs text-stone-500" aria-label={`${likes ?? item.likes} likes`}>
            <Heart className="size-3.5" aria-hidden /> {likes ?? item.likes}
          </span>
        </div>
        <p className="truncate text-xs text-stone-500">
          {TRADITION[item.tradition]} · {occasion}
          {item.occasions.length > 1 ? ` +${item.occasions.length - 1}` : ""}
        </p>
        <p className="text-sm text-stone-800">
          <PriceTag templateId={item.id} item={f} />
        </p>
        <div className="mt-auto grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={() => onPreview(item.id, f)}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full text-sm font-medium text-stone-800 ring-1 ring-stone-900/15 hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b8860b]"
          >
            <Eye className="size-4" aria-hidden /> Preview
          </button>
          <Link
            href={`/editor/${item.id}?format=${f}`}
            className="inline-flex h-10 items-center justify-center rounded-full bg-gradient-to-br from-[#9b2335] to-[#6b1020] text-sm font-medium text-amber-50 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b8860b]"
          >
            Edit this
          </Link>
        </div>
      </div>
    </article>
  );
}
