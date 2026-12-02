import { MAX_SALE } from "./config";

/**
 * Automatic sales. Each sale is real: it has a start and an end, the lower
 * price is what everyone pays while it runs, and the regular price applies
 * again afterwards. Discounts are capped at MAX_SALE (30%). This file has no
 * server-only code, so the browser shows exactly what the server charges.
 *
 * Why it works this way: India's Consumer Protection Act and the CCPA's 2023
 * dark-pattern guidelines treat a struck-out price that was never charged, or
 * a countdown that restarts, as misleading. Real, time-boxed sales are fine.
 */
export type Sale = { id: string; name: string; pct: number; starts: number; ends: number };

/** Festive and seasonal sales, by date (India time). Add rows to run more. */
export const SEASONAL_SALES: { id: string; name: string; from: string; to: string; pct: number; templates?: string[] }[] = [
  { id: "wedding-season-2026", name: "Wedding season sale", from: "2026-11-20", to: "2026-12-15", pct: 0.2 },
  { id: "new-year-2027", name: "New Year sale", from: "2026-12-26", to: "2027-01-03", pct: 0.15 },
  { id: "valentine-2027", name: "Valentine's week sale", from: "2027-02-07", to: "2027-02-14", pct: 0.15 },
  { id: "holi-2027", name: "Holi sale", from: "2027-03-18", to: "2027-03-24", pct: 0.15 },
];

/** Weekends: a smaller sale on every design, Saturday and Sunday (India time). */
export const WEEKEND_SALE = { pct: 0.1, name: "Weekend sale" };
/** Design of the week: one design at the deepest discount, Monday to Sunday, rotating through the catalogue. */
export const DESIGN_OF_THE_WEEK = { pct: 0.3, name: "Design of the week" };
/** Designs in the rotation, in order. */
export const ROTATION = ["rang-mahal", "gulabi-bagh", "shubh-vivah", "panna", "ivory-elegance", "noor-mahal", "haldi-hues", "genda-phool", "lavender-haze", "ivory-minimal"];

const IST = 5.5 * 3_600_000;
const DAY = 86_400_000;
/** Midnight India time at the start of the day containing `t`. */
const istDayStart = (t: number) => Math.floor((t + IST) / DAY) * DAY - IST;
const istDate = (d: string) => Date.parse(`${d}T00:00:00+05:30`);

function candidates(templateId: string, at: number): Sale[] {
  const out: Sale[] = [];
  for (const s of SEASONAL_SALES) {
    const starts = istDate(s.from);
    const ends = istDate(s.to) + DAY - 1;
    if (at >= starts && at <= ends && (!s.templates || s.templates.includes(templateId))) out.push({ id: s.id, name: s.name, pct: s.pct, starts, ends });
  }
  const dayStart = istDayStart(at);
  const weekday = new Date(dayStart + IST).getUTCDay(); // 0 Sunday … 6 Saturday, India time
  const monday = dayStart - ((weekday + 6) % 7) * DAY;
  if (weekday === 6 || weekday === 0) {
    const saturday = weekday === 6 ? dayStart : dayStart - DAY;
    out.push({ id: `weekend-${saturday}`, name: WEEKEND_SALE.name, pct: WEEKEND_SALE.pct, starts: saturday, ends: saturday + 2 * DAY - 1 });
  }
  const week = Math.floor(monday / (7 * DAY));
  if (ROTATION.length && ROTATION[((week % ROTATION.length) + ROTATION.length) % ROTATION.length] === templateId) {
    out.push({ id: `dotw-${monday}`, name: DESIGN_OF_THE_WEEK.name, pct: DESIGN_OF_THE_WEEK.pct, starts: monday, ends: monday + 7 * DAY - 1 });
  }
  return out;
}

/** The best sale on a design at a moment (sales don't stack), capped at 30%. */
export function activeSale(templateId: string, at = Date.now()): Sale | null {
  const best = candidates(templateId, at)
    .filter((c) => c.pct > 0)
    .sort((a, b) => b.pct - a.pct)[0];
  return best ? { ...best, pct: Math.min(best.pct, MAX_SALE) } : null;
}

export const salePrice = (regular: number, pct: number) => Math.round(regular * (1 - Math.min(pct, MAX_SALE)));

/** "ends Sun, 6 Dec" in India time. */
export function saleEndsLabel(sale: Sale) {
  return new Date(sale.ends).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
}
