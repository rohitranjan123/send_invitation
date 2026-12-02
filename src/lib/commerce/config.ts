/**
 * Brand, prices and plans. Prices are in rupees and include GST; they are
 * the growth plan's starting points and are meant to be tested and changed.
 */
export const BRAND = {
  name: "Invite Studio",
  supportHours: "24×7",
};

/** WhatsApp Business number in international format without "+", e.g. 919876543210. */
export const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "919569114916";

export type PlanId = "video" | "pdf" | "website" | "eventPack";
/** What a purchase can unlock. */
export type Unlock = "video" | "pdf" | "website" | "mapQr";

export type Plan = {
  id: PlanId;
  name: string;
  price: number;
  blurb: string;
  features: string[];
  /** Which exports this plan unlocks without a watermark. */
  unlocks: Unlock[];
  highlight?: boolean;
};

export const PLANS: Record<PlanId, Plan> = {
  pdf: {
    id: "pdf",
    name: "PDF card",
    price: 249,
    blurb: "One invite as a PDF",
    features: ["Print-ready and image PDF", "No watermark", "3 rounds of changes after purchase", "Re-download any time"],
    unlocks: ["pdf"],
  },
  video: {
    id: "video",
    name: "Video invite",
    price: 499,
    blurb: "One animated video",
    features: ["HD and WhatsApp-size files", "Your music, trimmed", "No watermark", "3 rounds of changes after purchase"],
    unlocks: ["video"],
  },
  website: {
    id: "website",
    name: "Website invite",
    price: 399,
    blurb: "A scrolling invitation website",
    features: ["Opening animation and scroll effects", "Every function with maps and calendar", "Guest replies, personal guest links and photo album", "Update details any time"],
    unlocks: ["website"],
  },
  eventPack: {
    id: "eventPack",
    name: "Event pack",
    price: 999,
    blurb: "Video and website invite, every function",
    features: ["All slides and functions in one design", "Video and website invite", "Map location and QR code included", "No watermark", "3 rounds of changes after purchase"],
    unlocks: ["video", "pdf", "website", "mapQr"],
    highlight: true,
  },
};

export type AddonId = "matchingPdf" | "mapQr";
export type Addon = { id: AddonId; name: string; price: number; blurb: string };

/** Add-ons. Like every value in this file, the control panel can change these (src/lib/settings). */
export const ADDONS: Record<AddonId, Addon> = {
  matchingPdf: { id: "matchingPdf", name: "Matching PDF card", price: 149, blurb: "The same design as a PDF, for printing or WhatsApp" },
  mapQr: {
    id: "mapQr",
    name: "Map location and QR code",
    price: 99,
    blurb: "A scannable QR code on every function, opening Google Maps directions to the venue, plus print-ready QR images",
  },
};

/**
 * Rounds of changes included after purchase. The version first downloaded is
 * free; each new version after that (different names, dates, text, photos,
 * slides) uses one edit. Downloading a version again never does.
 */
export const LIMITS = { freeEdits: 3 };

/** What the made-for-you service promises (placeholders until confirmed). */
export const DONE_FOR_YOU = { price: 2499, firstDraftDays: 2, revisions: 2 };

/**
 * Referrals: a family's link gives friends money off, and the family earns
 * credit for each friend who buys. Amounts in rupees (placeholders until
 * confirmed). Credit never expires and has no cash value.
 */
export const REFERRAL = { friendDiscount: 100, referrerCredit: 100 };

export const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/** What an order unlocks: its plan plus any add-ons. */
export function unlocksOf(plan: PlanId, addons: AddonId[]): Unlock[] {
  const u = new Set<Unlock>(PLANS[plan].unlocks);
  if (addons.includes("matchingPdf")) u.add("pdf");
  if (addons.includes("mapQr")) u.add("mapQr");
  return [...u];
}

/** Discounts never go deeper than this off the regular price (sales). */
export const MAX_SALE = 0.3;
/** First-visit offer: this much off a first purchase, for this long after the first visit. */
export const WELCOME = { pct: 0.1, hours: 48 };
