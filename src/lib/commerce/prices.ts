import { ADDONS, PLANS, type AddonId, type PlanId } from "./config";
import { activeSale, salePrice, type Sale } from "./sales";

/**
 * What each design costs (the regular price), in rupees including GST. Every
 * design has its own video, PDF, website and event-pack price (and add-on
 * prices); anything left out falls back to the default in config.ts.
 *
 * The server charges from this table, never from the browser, so changing a
 * number here changes what customers pay. Sales (sales.ts) take up to 30%
 * off these regular prices for a limited, real period.
 */
export type PriceList = Record<PlanId | AddonId, number>;

export const TEMPLATE_PRICES: Record<string, Partial<PriceList>> = {
  // Hand-painted art, many slides: the premium design
  "rang-mahal": { video: 699, pdf: 299, website: 599, eventPack: 1299, matchingPdf: 199 },
  "shubh-vivah": { video: 499, pdf: 249, website: 449, eventPack: 999, matchingPdf: 149 },
  "ivory-elegance": { video: 449, pdf: 229, website: 399, eventPack: 899, matchingPdf: 149 },
  // Simple, playful design for smaller functions
  "haldi-hues": { video: 349, pdf: 179, website: 299, eventPack: 699, matchingPdf: 99 },
  // PDF cards (PDF only)
  "gulabi-bagh": { pdf: 199 },
  panna: { pdf: 249 },
  "noor-mahal": { pdf: 249 },
  "ivory-minimal": { pdf: 149 },
  "genda-phool": { pdf: 179 },
  "lavender-haze": { pdf: 179 },
};

/** Every regular price for one design. */
export function pricesFor(templateId: string): PriceList {
  const own = TEMPLATE_PRICES[templateId] ?? {};
  return {
    video: own.video ?? PLANS.video.price,
    pdf: own.pdf ?? PLANS.pdf.price,
    website: own.website ?? PLANS.website.price,
    eventPack: own.eventPack ?? PLANS.eventPack.price,
    matchingPdf: own.matchingPdf ?? ADDONS.matchingPdf.price,
    mapQr: own.mapQr ?? ADDONS.mapQr.price,
  };
}

export const planPrice = (templateId: string, plan: PlanId) => pricesFor(templateId)[plan];
export const addonPrice = (templateId: string, addon: AddonId) => pricesFor(templateId)[addon];

/** Regular price of a plan plus add-ons on one design (before any sale). */
export function orderPrice(templateId: string, plan: PlanId, addons: AddonId[]) {
  return planPrice(templateId, plan) + addons.reduce((s, a) => s + addonPrice(templateId, a), 0);
}

/** What a shopper sees right now for one item: regular price, and the sale price if a sale is on. */
export type ShownPrice = { regular: number; now: number; sale: Sale | null };

export function shownPrice(templateId: string, item: PlanId | AddonId, at = Date.now()): ShownPrice {
  const regular = pricesFor(templateId)[item];
  const sale = activeSale(templateId, at);
  return { regular, now: sale ? salePrice(regular, sale.pct) : regular, sale };
}

/** The lowest price customers pay right now across designs, for "from ₹…" lines. */
export function lowestPrice(item: PlanId, templateIds: string[], at = Date.now()) {
  return Math.min(...templateIds.map((id) => shownPrice(id, item, at).now));
}
