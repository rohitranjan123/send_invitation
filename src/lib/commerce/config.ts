/**
 * Brand, prices and plans. Prices are in rupees and include GST; they are
 * the growth plan's starting points and are meant to be tested and changed.
 */
export const BRAND = {
  name: "Invite Studio",
  supportHours: "9 am to 9 pm IST",
};

/** WhatsApp Business number in international format without "+", e.g. 919876543210. */
export const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "";

export type PlanId = "video" | "pdf" | "eventPack";

export type Plan = {
  id: PlanId;
  name: string;
  price: number;
  blurb: string;
  features: string[];
  /** Which exports this plan unlocks without a watermark. */
  unlocks: ("video" | "pdf")[];
  highlight?: boolean;
};

export const PLANS: Record<PlanId, Plan> = {
  pdf: {
    id: "pdf",
    name: "PDF card",
    price: 249,
    blurb: "One invite as a PDF",
    features: ["Print-ready and image PDF", "No watermark", "3 rounds of changes after purchase", "Re-download any time", "Live invite page with RSVP"],
    unlocks: ["pdf"],
  },
  video: {
    id: "video",
    name: "Video invite",
    price: 499,
    blurb: "One animated video",
    features: ["HD and WhatsApp-size files", "Your music, trimmed", "No watermark", "3 rounds of changes after purchase", "Live invite page with RSVP"],
    unlocks: ["video"],
  },
  eventPack: {
    id: "eventPack",
    name: "Event pack",
    price: 999,
    blurb: "Every function, video and PDF",
    features: ["All slides and functions in one design", "Video and PDF versions", "HD and WhatsApp-size files", "No watermark", "3 rounds of changes after purchase", "Live invite page with RSVP"],
    unlocks: ["video", "pdf"],
    highlight: true,
  },
};

export const ADDONS = {
  matchingPdf: { id: "matchingPdf", name: "Matching PDF card", price: 149, blurb: "The same design as a PDF, for printing or WhatsApp" },
} as const;
export type AddonId = keyof typeof ADDONS;

/**
 * Rounds of changes included after purchase. The version first downloaded is
 * free; each new version after that (different names, dates, text, photos,
 * slides) uses one edit. Downloading a version again never does.
 */
export const FREE_EDITS = 3;

export const DONE_FOR_YOU_PRICE = 2499;
/** What the made-for-you service promises (placeholders until confirmed). */
export const DONE_FOR_YOU = { price: DONE_FOR_YOU_PRICE, firstDraftDays: 2, revisions: 2 } as const;

/**
 * Referrals: a family's link gives friends money off, and the family earns
 * credit for each friend who buys. Amounts in rupees (placeholders until
 * confirmed). Credit never expires and has no cash value.
 */
export const REFERRAL = { friendDiscount: 100, referrerCredit: 100 } as const;

export const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/** What an order unlocks: its plan plus any add-ons. */
export function unlocksOf(plan: PlanId, addons: AddonId[]): ("video" | "pdf")[] {
  const u = new Set(PLANS[plan].unlocks);
  if (addons.includes("matchingPdf")) u.add("pdf");
  return [...u];
}
