import type { PriceList } from "@/lib/commerce/prices";
import type { OccasionId } from "@/remotion/occasions";
import type { Template } from "@/remotion/schema";

/**
 * Catalogue types, labels and the filtering behind the templates page.
 * No server-only code, so the browser can use it too.
 */
export type Format = "video" | "pdf" | "website";
export type Badge = "featured" | "new" | "bestseller" | "premium";

export type CatalogItem = {
  id: string;
  name: string;
  description: string;
  formats: Format[];
  occasions: OccasionId[];
  tradition: Template["tradition"];
  style: Template["style"];
  /** PDF pages or video slides the design starts with. */
  pages: number;
  addedAt: string;
  prices: PriceList;
  poster: string | null;
  badges: Badge[];
  likes: number;
};

/* ----------------------------- filtering ----------------------------- */

export const SORTS = { popular: "Most popular", new: "Newest", "price-asc": "Price: low to high", "price-desc": "Price: high to low" } as const;
export type Sort = keyof typeof SORTS;
export const PRICE_BANDS = { "under-300": "Under ₹300", "300-599": "₹300 – ₹599", "600-plus": "₹600 and above" } as const;
export type PriceBand = keyof typeof PRICE_BANDS;
export const PAGE_SIZE = 24;

export type Query = {
  format?: Format;
  occasion?: OccasionId[];
  tradition?: string[];
  style?: string[];
  badge?: Badge[];
  price?: PriceBand[];
  q?: string;
  sort?: Sort;
  page?: number;
};

/** The price that matters for a card: the chosen format's, or the design's lowest. */
export const cardPrice = (item: CatalogItem, format?: Format) => (format ? item.prices[format] : Math.min(...item.formats.map((f) => item.prices[f])));

const inBand = (price: number, band: PriceBand) => (band === "under-300" ? price < 300 : band === "300-599" ? price >= 300 && price < 600 : price >= 600);

export function filterCatalog(items: CatalogItem[], q: Query) {
  const words = (q.q ?? "").toLowerCase().split(/\s+/).filter(Boolean);
  const match = (i: CatalogItem, skip?: keyof Query) =>
    (skip === "format" || !q.format || i.formats.includes(q.format)) &&
    (skip === "occasion" || !q.occasion?.length || q.occasion.some((o) => i.occasions.includes(o))) &&
    (skip === "tradition" || !q.tradition?.length || q.tradition.includes(i.tradition)) &&
    (skip === "style" || !q.style?.length || q.style.some((s) => (i.style as string[]).includes(s))) &&
    (skip === "badge" || !q.badge?.length || q.badge.some((b) => i.badges.includes(b))) &&
    (skip === "price" || !q.price?.length || q.price.some((b) => inBand(cardPrice(i, q.format), b))) &&
    (!words.length || words.every((w) => `${i.name} ${i.description} ${i.occasions.join(" ")} ${i.style.join(" ")} ${i.tradition}`.toLowerCase().includes(w)));

  const results = items.filter((i) => match(i));
  const sort = q.sort ?? "popular";
  results.sort((a, b) => {
    if (sort === "new") return b.addedAt.localeCompare(a.addedAt);
    if (sort === "price-asc") return cardPrice(a, q.format) - cardPrice(b, q.format);
    if (sort === "price-desc") return cardPrice(b, q.format) - cardPrice(a, q.format);
    // Popular: featured and best sellers first, then likes, then newest.
    const score = (i: CatalogItem) => (i.badges.includes("bestseller") ? 1000 : 0) + (i.badges.includes("featured") ? 500 : 0) + i.likes * 10;
    return score(b) - score(a) || b.addedAt.localeCompare(a.addedAt);
  });

  // How many results each option would give (with the other filters applied), for the filter list.
  const count = (key: keyof Query, test: (i: CatalogItem) => boolean) => items.filter((i) => match(i, key) && test(i)).length;
  const facets = {
    format: { all: count("format", () => true), video: count("format", (i) => i.formats.includes("video")), pdf: count("format", (i) => i.formats.includes("pdf")), website: count("format", (i) => i.formats.includes("website")) },
    occasion: (o: OccasionId) => count("occasion", (i) => i.occasions.includes(o)),
    tradition: (t: string) => count("tradition", (i) => i.tradition === t),
    style: (s: string) => count("style", (i) => (i.style as string[]).includes(s)),
    badge: (b: Badge) => count("badge", (i) => i.badges.includes(b)),
    price: (b: PriceBand) => count("price", (i) => inBand(cardPrice(i, q.format), b)),
  };

  const pages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, q.page ?? 1), pages);
  return { total: results.length, page, pages, items: results.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), facets };
}

/** Read the page's URL query into a filter. */
export function parseQuery(sp: Record<string, string | string[] | undefined>): Query {
  const list = (k: string) => {
    const v = sp[k];
    return (Array.isArray(v) ? v : v ? v.split(",") : []).filter(Boolean);
  };
  const format = typeof sp.format === "string" && ["video", "pdf", "website"].includes(sp.format) ? (sp.format as Format) : undefined;
  const sort = typeof sp.sort === "string" && sp.sort in SORTS ? (sp.sort as Sort) : undefined;
  return {
    format,
    occasion: list("occasion") as OccasionId[],
    tradition: list("tradition"),
    style: list("style"),
    badge: list("badge").filter((b): b is Badge => ["featured", "new", "bestseller", "premium"].includes(b)),
    price: list("price").filter((b): b is PriceBand => b in PRICE_BANDS),
    q: typeof sp.q === "string" ? sp.q.slice(0, 60) : undefined,
    sort,
    page: Number(sp.page) || 1,
  };
}

export const TRADITIONS = { hindu: "Hindu", muslim: "Muslim", sikh: "Sikh", christian: "Christian", jain: "Jain", general: "For everyone" } as const;
export const STYLES = { elegant: "Elegant", minimal: "Minimal", floral: "Floral", royal: "Royal", traditional: "Traditional", modern: "Modern", playful: "Playful", illustrated: "Illustrated" } as const;
export const BADGES: Record<Badge, string> = { featured: "Featured", new: "New", bestseller: "Best seller", premium: "Premium" };
export const FORMAT_LABEL: Record<Format, string> = { video: "Video", pdf: "PDF", website: "Website" };
