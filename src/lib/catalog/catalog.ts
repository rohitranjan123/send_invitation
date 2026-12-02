import { existsSync } from "node:fs";
import path from "node:path";
import { paidCountsByTemplate } from "@/lib/commerce/orders";
import { pricesFor } from "@/lib/commerce/prices";
import { listTemplates } from "@/lib/templates/registry";
import { readJson } from "@/lib/growth/store";
import { ensureSettings } from "@/lib/settings/store";

/**
 * The template catalogue: light metadata for every design (no layouts), the
 * badges, and the filtering, sorting and paging behind the templates page.
 * Works the same for 10 designs or 2,000: filters run over this small list,
 * and cards show poster images instead of live players.
 */
import type { Badge, CatalogItem, Format } from "./shared";
export * from "./shared";

export const NEW_DAYS = 30;
/** A design is a best seller with this many paid orders in the last 60 days, and in the top 3. */
const BESTSELLER_MIN = 3;
const PREMIUM_FROM = { video: 599, pdf: 249, website: 549, eventPack: 1199 } as const;

const posterOf = (id: string) => (existsSync(path.join(/* turbopackIgnore: true */ process.cwd(), "public/thumbs", `${id}.webp`)) ? `/thumbs/${id}.webp` : null);

export function catalog(now = Date.now()): CatalogItem[] {
  ensureSettings();
  const sales = paidCountsByTemplate(now - 60 * 86_400_000);
  const top = Object.entries(sales)
    .filter(([, n]) => n >= BESTSELLER_MIN)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([id]) => id);
  const stats = readJson<Record<string, { likes: string[] }>>("template-stats.json", {});
  return listTemplates().map((t) => {
    const prices = pricesFor(t.id);
    const badges: Badge[] = [];
    if (t.featured) badges.push("featured");
    if (now - Date.parse(`${t.addedAt}T00:00:00+05:30`) < NEW_DAYS * 86_400_000) badges.push("new");
    if (top.includes(t.id)) badges.push("bestseller");
    if (t.formats.some((f) => prices[f] >= PREMIUM_FROM[f])) badges.push("premium");
    return {
      id: t.id,
      name: t.name,
      description: t.description,
      formats: t.formats as Format[],
      occasions: t.occasions,
      tradition: t.tradition,
      style: t.style,
      pages: t.defaultSlides.length,
      addedAt: t.addedAt,
      prices,
      poster: posterOf(t.id),
      badges,
      likes: stats[t.id]?.likes.length ?? 0,
    };
  });
}

