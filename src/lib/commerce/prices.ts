import { ADDONS, PLANS, type AddonId, type PlanId } from "./config";

/**
 * What each design costs, in rupees including GST. Every design has its own
 * video, PDF and event-pack price (and matching-PDF add-on); anything left
 * out falls back to the default plan price in config.ts.
 *
 * The server charges from this table, never from the browser, so changing a
 * number here changes what customers pay. Starting points, to be tested.
 */
export type PriceList = { video: number; pdf: number; eventPack: number; matchingPdf: number };

export const TEMPLATE_PRICES: Record<string, Partial<PriceList>> = {
  // Hand-painted art, many slides: the premium design
  "rang-mahal": { video: 699, pdf: 299, eventPack: 1299, matchingPdf: 199 },
  "shubh-vivah": { video: 499, pdf: 249, eventPack: 999, matchingPdf: 149 },
  "ivory-elegance": { video: 449, pdf: 229, eventPack: 899, matchingPdf: 149 },
  // Simple, playful design for smaller functions
  "haldi-hues": { video: 349, pdf: 179, eventPack: 699, matchingPdf: 99 },
};

/** Every price for one design. */
export function pricesFor(templateId: string): PriceList {
  const own = TEMPLATE_PRICES[templateId] ?? {};
  return {
    video: own.video ?? PLANS.video.price,
    pdf: own.pdf ?? PLANS.pdf.price,
    eventPack: own.eventPack ?? PLANS.eventPack.price,
    matchingPdf: own.matchingPdf ?? ADDONS.matchingPdf.price,
  };
}

export const planPrice = (templateId: string, plan: PlanId) => pricesFor(templateId)[plan];
export const addonPrice = (templateId: string, addon: AddonId) => pricesFor(templateId)[addon];

/** The amount charged for a plan plus add-ons on one design. */
export function orderPrice(templateId: string, plan: PlanId, addons: AddonId[]) {
  return planPrice(templateId, plan) + addons.reduce((s, a) => s + addonPrice(templateId, a), 0);
}

/** The lowest price across designs, for "from ₹…" lines. */
export function lowestPrice(format: "video" | "pdf" | "eventPack", templateIds: string[]) {
  return Math.min(...templateIds.map((id) => pricesFor(id)[format]));
}
