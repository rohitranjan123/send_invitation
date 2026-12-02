import { z } from "zod";
import { ADDONS, BRAND, DONE_FOR_YOU, LIMITS, PLANS, REFERRAL, WELCOME } from "@/lib/commerce/config";
import { COUPONS } from "@/lib/commerce/coupons";
import { TEMPLATE_PRICES } from "@/lib/commerce/prices";
import { DESIGN_OF_THE_WEEK, ROTATION, SEASONAL_SALES, WEEKEND_SALE } from "@/lib/commerce/sales";
import { LEGAL } from "@/lib/legal";
import { CONTACT } from "@/lib/site/contact";
import { FAQ } from "@/lib/site/faq";

/**
 * Everything the control panel can change. The app's code keeps its values
 * in plain objects (prices, sales, coupons, contact, FAQ…); applying settings
 * updates those objects in place, on the server and in the browser, so every
 * screen and every charge uses the same numbers. Defaults are the values
 * written in the code.
 */

/** Things that can be switched on and off. */
export const FEATURES = {
  offerBar: true,
  scrollNudge: true,
  websiteInvites: true,
  mapQr: true,
  madeForYou: true,
  coupons: true,
  referrals: true,
  welcomeOffer: true,
  sales: true,
  likes: true,
  contactForm: true,
  whatsappHelp: true,
};
export type FeatureKey = keyof typeof FEATURES;

export const FEATURE_LABELS: Record<FeatureKey, string> = {
  offerBar: "Offer bar above the header",
  scrollNudge: "Start window opens now and then on scroll",
  websiteInvites: "Sell website invites",
  mapQr: "Sell the map location and QR code add-on",
  madeForYou: "Made-for-you service",
  coupons: "Coupon codes at checkout",
  referrals: "Referral codes and credit",
  welcomeOffer: "First-visit discount",
  sales: "Automatic sales (seasonal, weekend, design of the week)",
  likes: "Likes and shares on templates",
  contactForm: "Contact form",
  whatsappHelp: "Floating WhatsApp help button",
};

/** Words and links shown around the site. */
export const CONTENT = {
  heroTitle: "Invitations that feel like the occasion.",
  heroSubtitle: "Animated video invites, elegant PDF cards and website invites for weddings, birthdays, griha pravesh, pujas and more. See your own names on real designs in under a minute, in your language.",
  /** An optional line in the offer bar (shown when there's no first-visit offer or sale). */
  announcement: "",
  announcementLink: "",
};

/** Search engines, AI answer engines and social previews. */
export const SEO = {
  siteUrl: process.env.APP_URL ?? "http://localhost:3000",
  title: "Invite Studio: video, PDF and website invitations for Indian celebrations",
  description: "Make wedding, engagement, birthday, griha pravesh and puja invitations as an animated video, a printable PDF card or a website where guests reply (RSVP). 12 Indian languages. Free to try.",
  keywords: ["wedding invitation video", "e-invite", "digital wedding card", "PDF invitation", "invitation website", "griha pravesh invitation", "birthday invitation video", "Hindi wedding card"],
  allowAiCrawlers: true,
  googleVerification: "",
};

/** Who can open the control panel (numbers in international format without +). */
export const ADMINS = { phones: ["919569114916"], emails: ["rohit2020official@gmail.com"] };

const pct = z.number().min(0).max(0.3);
const priceList = z.record(z.string(), z.number().int().min(0).max(100_000).optional());

export const settingsSchema = z.object({
  brand: z.object({ name: z.string().min(1).max(60), supportHours: z.string().max(40) }),
  contact: z.object({
    email: z.string().max(120),
    phone: z.string().max(30),
    phoneHref: z.string().max(40),
    whatsapp: z.string().regex(/^\d{8,15}$/),
    whatsappHours: z.string().max(40),
    callHours: z.string().max(80),
    social: z.array(z.object({ name: z.string().max(30), url: z.string().max(200) })).max(12),
  }),
  legal: z.object({
    brand: z.string().max(60),
    company: z.string().max(120),
    address: z.string().max(240),
    email: z.string().max(120),
    phone: z.string().max(30),
    grievanceOfficer: z.string().max(120),
    grievanceEmail: z.string().max(120),
    city: z.string().max(60),
    website: z.string().max(80),
    updated: z.string().max(40),
  }),
  features: z.object(Object.fromEntries(Object.keys(FEATURES).map((k) => [k, z.boolean()])) as Record<FeatureKey, z.ZodBoolean>),
  content: z.object({ heroTitle: z.string().max(120), heroSubtitle: z.string().max(400), announcement: z.string().max(140), announcementLink: z.string().max(200) }),
  seo: z.object({
    siteUrl: z.string().max(120),
    title: z.string().max(120),
    description: z.string().max(300),
    keywords: z.array(z.string().max(60)).max(30),
    allowAiCrawlers: z.boolean(),
    googleVerification: z.string().max(100),
  }),
  commerce: z.object({
    planPrices: z.object({ video: z.number().int().min(0), pdf: z.number().int().min(0), website: z.number().int().min(0), eventPack: z.number().int().min(0) }),
    addonPrices: z.object({ matchingPdf: z.number().int().min(0), mapQr: z.number().int().min(0) }),
    templatePrices: z.record(z.string(), priceList),
    freeEdits: z.number().int().min(0).max(20),
    referral: z.object({ friendDiscount: z.number().int().min(0).max(5000), referrerCredit: z.number().int().min(0).max(5000) }),
    welcome: z.object({ pct, hours: z.number().int().min(1).max(720) }),
    doneForYou: z.object({ price: z.number().int().min(0), firstDraftDays: z.number().int().min(1).max(60), revisions: z.number().int().min(0).max(20) }),
    sales: z.object({
      seasonal: z.array(z.object({ id: z.string().max(60), name: z.string().max(60), from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), pct, templates: z.array(z.string()).optional() })).max(60),
      weekendPct: pct,
      weekendName: z.string().max(40),
      dotwPct: pct,
      dotwName: z.string().max(40),
      rotation: z.array(z.string().max(60)).max(500),
    }),
    coupons: z
      .array(
        z.object({
          code: z.string().regex(/^[A-Z0-9]{3,20}$/),
          label: z.string().max(80),
          pct: z.number().min(0).max(0.9).optional(),
          flat: z.number().int().min(0).max(10_000).optional(),
          maxOff: z.number().int().min(0).optional(),
          minSpend: z.number().int().min(0).optional(),
          expires: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
          maxUses: z.number().int().min(0).optional(),
          firstOrderOnly: z.boolean().optional(),
        }),
      )
      .max(200),
  }),
  faq: z.array(z.object({ id: z.string().max(40), title: z.string().max(80), items: z.array(z.object({ q: z.string().max(200), a: z.string().max(2000), top: z.boolean().optional() })).max(60) })).max(20),
  admins: z.object({ phones: z.array(z.string().regex(/^\d{8,15}$/)).max(20), emails: z.array(z.string().max(120)).max(20) }),
});
export type Settings = z.infer<typeof settingsSchema>;

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));

/** The current values, read from the live objects. */
export function snapshot(): Settings {
  return clone({
    brand: BRAND,
    contact: CONTACT,
    legal: LEGAL,
    features: FEATURES,
    content: CONTENT,
    seo: SEO,
    commerce: {
      planPrices: { video: PLANS.video.price, pdf: PLANS.pdf.price, website: PLANS.website.price, eventPack: PLANS.eventPack.price },
      addonPrices: { matchingPdf: ADDONS.matchingPdf.price, mapQr: ADDONS.mapQr.price },
      templatePrices: TEMPLATE_PRICES,
      freeEdits: LIMITS.freeEdits,
      referral: REFERRAL,
      welcome: WELCOME,
      doneForYou: DONE_FOR_YOU,
      sales: { seasonal: SEASONAL_SALES, weekendPct: WEEKEND_SALE.pct, weekendName: WEEKEND_SALE.name, dotwPct: DESIGN_OF_THE_WEEK.pct, dotwName: DESIGN_OF_THE_WEEK.name, rotation: ROTATION },
      coupons: COUPONS,
    },
    faq: FAQ,
    admins: ADMINS,
  }) as Settings;
}

/** The values written in the code, kept before any settings are applied. */
export const DEFAULTS: Settings = snapshot();

const replaceArray = <T>(target: T[], next: T[]) => target.splice(0, target.length, ...clone(next));
const replaceRecord = (target: Record<string, unknown>, next: Record<string, unknown>) => {
  for (const k of Object.keys(target)) delete target[k];
  Object.assign(target, clone(next));
};

/** Make these settings the live values everywhere in this process (server or browser). */
export function applySettings(s: Settings) {
  Object.assign(BRAND, s.brand);
  Object.assign(CONTACT, { ...s.contact, social: clone(s.contact.social) });
  Object.assign(LEGAL, s.legal);
  Object.assign(FEATURES, s.features);
  Object.assign(CONTENT, s.content);
  Object.assign(SEO, { ...s.seo, keywords: [...s.seo.keywords] });
  const c = s.commerce;
  for (const k of ["video", "pdf", "website", "eventPack"] as const) PLANS[k].price = c.planPrices[k];
  ADDONS.matchingPdf.price = c.addonPrices.matchingPdf;
  ADDONS.mapQr.price = c.addonPrices.mapQr;
  replaceRecord(TEMPLATE_PRICES, c.templatePrices);
  LIMITS.freeEdits = c.freeEdits;
  Object.assign(REFERRAL, c.referral);
  Object.assign(WELCOME, c.welcome);
  Object.assign(DONE_FOR_YOU, c.doneForYou);
  // Switched-off features act as zero: no sales, no welcome offer.
  replaceArray(SEASONAL_SALES, s.features.sales ? c.sales.seasonal : []);
  WEEKEND_SALE.pct = s.features.sales ? c.sales.weekendPct : 0;
  WEEKEND_SALE.name = c.sales.weekendName;
  DESIGN_OF_THE_WEEK.pct = s.features.sales ? c.sales.dotwPct : 0;
  DESIGN_OF_THE_WEEK.name = c.sales.dotwName;
  replaceArray(ROTATION, c.sales.rotation);
  replaceArray(COUPONS, s.features.coupons ? c.coupons : []);
  if (!s.features.welcomeOffer) WELCOME.pct = 0;
  if (!s.features.referrals) Object.assign(REFERRAL, { friendDiscount: 0, referrerCredit: 0 });
  replaceArray(FAQ, s.faq);
  Object.assign(ADMINS, { phones: [...s.admins.phones], emails: [...s.admins.emails] });
}

/** Deep-merge saved settings over the code's defaults (new settings keep working with old files). */
export function mergeSettings(base: Settings, patch: unknown): Settings {
  const merge = (a: unknown, b: unknown): unknown => {
    if (Array.isArray(a) || Array.isArray(b)) return b === undefined ? a : b;
    if (a && typeof a === "object" && b && typeof b === "object") {
      const out: Record<string, unknown> = { ...(a as Record<string, unknown>) };
      for (const [k, v] of Object.entries(b as Record<string, unknown>)) out[k] = merge(out[k], v);
      return out;
    }
    return b === undefined ? a : b;
  };
  return settingsSchema.parse(merge(base, patch));
}

/** What the browser may see (no admin list). */
export function publicSettings(s: Settings) {
  const { admins: _admins, ...rest } = s;
  void _admins;
  return rest;
}
export type PublicSettings = ReturnType<typeof publicSettings>;
