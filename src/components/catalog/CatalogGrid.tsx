"use client";

import type { CatalogItem, Format } from "@/lib/catalog/shared";
import { TemplateCard } from "./TemplateCard";
import { openTemplatePreview } from "./TemplatePreview";
import { useTemplateStats } from "./useTemplateStats";

/** A grid of designs; previews open in the shared preview window. */
export function CatalogGrid({ items, format, className = "" }: { items: CatalogItem[]; format?: Format; className?: string }) {
  const { stats } = useTemplateStats(items.map((i) => i.id));
  return (
    <ul className={`grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4 ${className}`}>
      {items.map((item) => (
        <li key={item.id}>
          <TemplateCard item={item} format={format} likes={stats[item.id]?.likes} onPreview={openTemplatePreview} />
        </li>
      ))}
    </ul>
  );
}
