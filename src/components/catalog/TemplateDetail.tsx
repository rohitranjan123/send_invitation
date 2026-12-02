"use client";

import { useEffect } from "react";
import { Eye, Heart } from "lucide-react";
import type { CatalogItem } from "@/lib/catalog/shared";
import { PriceTag } from "@/components/commerce/PriceTag";
import { formatFor } from "./TemplateCard";
import { openTemplatePreview } from "./TemplatePreview";
import { useTemplateStats } from "./useTemplateStats";
import { AddToCart } from "@/components/cart/CartButton";

/** The top of a design's own page: poster, price per format, like, and preview. */
export function TemplateDetail({ item }: { item: CatalogItem }) {
  const { stats, like } = useTemplateStats([item.id]);
  const s = stats[item.id];
  const f = formatFor(item);
  // A shared link opens straight into the preview.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("preview") === "1") openTemplatePreview(item.id, f);
  }, [item.id, f]);
  return (
    <section className="grid gap-8 md:grid-cols-[minmax(0,420px)_1fr]">
      <button onClick={() => openTemplatePreview(item.id, f)} className="group relative overflow-hidden rounded-3xl bg-stone-100 shadow-xl ring-1 ring-stone-900/5" aria-label={`Preview ${item.name}`}>
        {item.poster && (
          // eslint-disable-next-line @next/next/no-img-element -- static poster
          <img src={item.poster} alt="" className="w-full" />
        )}
        <span className="absolute bottom-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-white/95 px-4 py-2 text-sm font-medium shadow">
          <Eye className="size-4" aria-hidden /> Preview
        </span>
      </button>
      <div className="flex flex-col gap-4">
        <h1 className="font-display text-5xl">{item.name}</h1>
        <p className="text-lg text-stone-600">{item.description}</p>
        <ul className="flex flex-col gap-2">
          {item.formats.map((x) => (
            <li key={x} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 ring-1 ring-stone-900/5">
              <span className="font-medium">{x === "pdf" ? `PDF card · ${item.pages} pages` : x === "video" ? "Video invite" : "Website invite"}</span>
              <span className="flex items-center gap-3">
                <PriceTag templateId={item.id} item={x} showEnds />
                <a href={`/editor/${item.id}?format=${x}`} className="inline-flex h-10 items-center rounded-full bg-gradient-to-br from-[#9b2335] to-[#6b1020] px-4 text-sm font-medium text-amber-50 hover:brightness-110">
                  Edit this
                </a>
                <AddToCart templateId={item.id} name={item.name} plan={x} className="inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-sm ring-1 ring-stone-900/15 hover:bg-stone-50" />
              </span>
            </li>
          ))}
        </ul>
        <button
          onClick={() => like(item.id)}
          aria-pressed={!!s?.liked}
          className={`inline-flex h-11 items-center gap-2 self-start rounded-full px-4 text-sm ring-1 ${s?.liked ? "bg-rose-50 text-rose-700 ring-rose-200" : "bg-white ring-stone-900/10"}`}
        >
          <Heart className={`size-4 ${s?.liked ? "fill-current" : ""}`} aria-hidden /> {s?.liked ? "Liked" : "Like"} · {s?.likes ?? item.likes}
        </button>
      </div>
    </section>
  );
}
