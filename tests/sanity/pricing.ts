/**
 * Pricing sanity checks (no server needed): npm run sanity
 * Every design × plan × moment: sales never exceed 30%, the shopper's price
 * equals what an order charges, codes and offers follow their rules.
 */
import assert from "node:assert/strict";
import { ADDONS, MAX_SALE, PLANS, type PlanId } from "../../src/lib/commerce/config";
import { findCoupon } from "../../src/lib/commerce/coupons";
import { couponDiscount } from "../../src/lib/commerce/coupon-usage";
import { pricesFor, shownPrice } from "../../src/lib/commerce/prices";
import { priceQuote } from "../../src/lib/commerce/quote";
import { activeSale, ROTATION } from "../../src/lib/commerce/sales";
import { listTemplates } from "../../src/lib/templates/registry";
const TEMPLATES = listTemplates({ all: true });
import { catalog, filterCatalog } from "../../src/lib/catalog/catalog";
import { slideTypesOf } from "../../src/remotion/schema";
import { existsSync } from "node:fs";

let checks = 0;
const ok = (cond: unknown, msg: string) => {
  assert.ok(cond, msg);
  checks++;
};

const plans = Object.keys(PLANS) as PlanId[];
const DAY = 86_400_000;
const start = Date.parse("2026-11-01T00:00:00+05:30");

// 1. Every design has a positive price for everything, and the website plan exists.
for (const t of TEMPLATES) {
  const p = pricesFor(t.id);
  for (const k of [...plans, ...(Object.keys(ADDONS) as (keyof typeof ADDONS)[])]) ok(p[k] > 0, `${t.id} ${k} has a price`);
  ok(p.eventPack > Math.max(p.video, p.pdf, p.website), `${t.id}: the Event pack costs more than any single format`);
}

// 2. Over 120 days, every 6 hours: sales are capped, the shown price matches the quote.
let saleMoments = 0;
for (let at = start; at < start + 120 * DAY; at += DAY / 4) {
  for (const t of TEMPLATES) {
    const s = activeSale(t.id, at);
    if (s) {
      saleMoments++;
      ok(s.pct > 0 && s.pct <= MAX_SALE, `${t.id} sale ${s.name} is within 30%`);
      ok(at >= s.starts && at <= s.ends, `${t.id} sale ${s.name} is running at that moment`);
    }
    for (const plan of plans) {
      const shown = shownPrice(t.id, plan, at);
      const q = priceQuote({ templateId: t.id, plan, addons: [], firstOrder: false, now: at });
      ok(shown.now === q.subtotal && q.total === q.subtotal, `${t.id} ${plan}: shown ${shown.now} = charged ${q.total}`);
      ok(shown.now >= Math.round(shown.regular * (1 - MAX_SALE)), `${t.id} ${plan}: never more than 30% off`);
    }
  }
}
ok(saleMoments > 0, "some sales run in the period");

// 3. The design of the week rotates through every design.
const weekly = new Set<string>();
for (let w = 0; w < ROTATION.length * 2; w++) {
  const at = start + w * 7 * DAY + DAY;
  for (const id of ROTATION) if (activeSale(id, at)?.name === "Design of the week") weekly.add(id);
}
ok(weekly.size === ROTATION.length, "every design gets a turn as Design of the week");

// 4. Coupons: expiry, minimum spend, first order only, cap.
const shaadi = findCoupon("shaadi15")!;
ok(!!shaadi, "codes are case-insensitive");
const r1 = couponDiscount(shaadi, 5000, { firstOrder: false, now: Date.parse("2027-01-01T12:00:00+05:30") });
ok("off" in r1 && r1.off === 300, "a 15% code is capped at ₹300");
ok("error" in couponDiscount(shaadi, 100, { firstOrder: false, now: Date.parse("2027-01-01T12:00:00+05:30") }), "minimum spend is enforced");
ok("error" in couponDiscount(shaadi, 1000, { firstOrder: false, now: Date.parse("2027-04-01T12:00:00+05:30") }), "expired codes are refused");
ok("error" in couponDiscount(findCoupon("FIRST100")!, 1000, { firstOrder: false, now: Date.parse("2027-01-01T12:00:00+05:30") }), "first-order codes need a first order");

// 5. Quotes: one code discount only; unknown codes explain themselves.
const q = priceQuote({ templateId: "rang-mahal", plan: "eventPack", addons: [], code: "NOPE", firstOrder: true, now: Date.parse("2027-01-10T12:00:00+05:30") });
ok(q.codeError === "That code isn't valid" && q.discount === null, "unknown codes are reported, nothing applied");
const q2 = priceQuote({ templateId: "rang-mahal", plan: "eventPack", addons: [], code: "SHAADI15", firstOrder: true, now: Date.parse("2027-01-10T12:00:00+05:30") });
ok(q2.discount?.code === "SHAADI15" && q2.total === q2.subtotal - q2.discount.amount, "a coupon applies once, on the sale price");
const q3 = priceQuote({ templateId: "haldi-hues", plan: "video", addons: ["mapQr"], firstOrder: false, now: Date.parse("2027-01-10T12:00:00+05:30") });
ok(q3.regular === pricesFor("haldi-hues").video + pricesFor("haldi-hues").mapQr, "add-ons add their own price");

// 6. Catalogue: PDF cards and video designs are separate; every design can draw its pages and has a poster.
for (const t of TEMPLATES) {
  ok(!(t.formats.includes("pdf") && t.formats.includes("video")), `${t.id}: a design is either a PDF card or a video design`);
  ok(!t.formats.includes("website") || t.formats.includes("video"), `${t.id}: website invites come from video designs`);
  for (const sl of t.defaultSlides) ok(slideTypesOf(t).includes(sl.type), `${t.id}: has a layout for its ${sl.type} page`);
  ok(existsSync(`public/thumbs/${t.id}.webp`), `${t.id}: has a poster (npm run thumbs)`);
  if (t.formats.includes("pdf")) ok(t.width / t.height > 0.7 && t.width / t.height < 0.73, `${t.id}: PDF pages are 5 x 7`);
}
const cat = catalog();
const byFormat = (f: "video" | "pdf" | "website") => filterCatalog(cat, { format: f }).total;
ok(byFormat("pdf") === TEMPLATES.filter((t) => t.formats.includes("pdf")).length, "PDF tab shows every PDF card");
ok(byFormat("website") === TEMPLATES.filter((t) => t.formats.includes("website")).length, "Website tab shows every website design");
ok(filterCatalog(cat, { badge: ["featured"] }).items.every((i) => i.badges.includes("featured")), "Featured filter shows only featured designs");
const asc = filterCatalog(cat, { sort: "price-asc", format: "pdf" }).items.map((i) => i.prices.pdf);
ok(asc.every((p, i) => i === 0 || asc[i - 1] <= p), "price sort is in order");
ok(filterCatalog(cat, { q: "zzzz-nothing" }).total === 0, "search with no match shows nothing");

console.log(`Pricing and catalogue sanity: ${checks} checks passed`);
