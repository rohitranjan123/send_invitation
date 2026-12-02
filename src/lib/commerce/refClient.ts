"use client";

/**
 * Keeps a referral code (?ref=) and the family's own credit key (?credit=)
 * in browser storage, so checkout can apply them later in the visit.
 */
const REF = "ref-code";
const CREDIT = "credit-key";
const REF_DAYS = 60;

export function captureRefParams() {
  try {
    const q = new URLSearchParams(window.location.search);
    const ref = q.get("ref");
    if (ref && /^[A-Z2-9]{6}$/.test(ref)) localStorage.setItem(REF, JSON.stringify({ code: ref, at: Date.now() }));
    const credit = q.get("credit");
    if (credit && /^[A-Za-z0-9_-]{12,40}$/.test(credit)) localStorage.setItem(CREDIT, credit);
  } catch {
    // storage unavailable
  }
}

export function storedRef(): string | null {
  try {
    const v = JSON.parse(localStorage.getItem(REF) ?? "null");
    return v && Date.now() - v.at < REF_DAYS * 86_400_000 ? v.code : null;
  } catch {
    return null;
  }
}

export function storedCredit(): string | null {
  try {
    return localStorage.getItem(CREDIT);
  } catch {
    return null;
  }
}

export function rememberCredit(key: string) {
  try {
    localStorage.setItem(CREDIT, key);
  } catch {
    // ignore
  }
}

/* ------------------------- where visitors came from ------------------------- */

/** First-touch attribution: the campaign that first brought this browser (kept 30 days). */
export type Attribution = { source: string; medium?: string; campaign?: string; landing: string; at: number };
const ATTR = "attribution";
const ATTR_DAYS = 30;

export function captureAttribution() {
  try {
    const q = new URLSearchParams(window.location.search);
    const existing = readAttribution();
    const source = q.get("utm_source") ?? (q.get("ref") ? "referral" : null);
    if (existing && !source) return;
    if (existing && existing.source !== "direct") return; // first touch wins
    const ref = document.referrer && !document.referrer.startsWith(window.location.origin) ? new URL(document.referrer).hostname.replace(/^www\./, "") : null;
    const a: Attribution = {
      source: (source ?? ref ?? "direct").slice(0, 40),
      ...(q.get("utm_medium") ? { medium: q.get("utm_medium")!.slice(0, 40) } : {}),
      ...(q.get("utm_campaign") ? { campaign: q.get("utm_campaign")!.slice(0, 60) } : {}),
      landing: window.location.pathname.slice(0, 120),
      at: Date.now(),
    };
    localStorage.setItem(ATTR, JSON.stringify(a));
  } catch {
    // storage unavailable
  }
}

export function readAttribution(): Attribution | null {
  try {
    const a = JSON.parse(localStorage.getItem(ATTR) ?? "null") as Attribution | null;
    return a && Date.now() - a.at < ATTR_DAYS * 86_400_000 ? a : null;
  } catch {
    return null;
  }
}

/** A link to share, tagged so we can tell where visitors and buyers came from. */
export function shareLink(url: string, source: string, medium = "share", campaign?: string) {
  const u = new URL(url, window.location.origin);
  u.searchParams.set("utm_source", source);
  u.searchParams.set("utm_medium", medium);
  if (campaign) u.searchParams.set("utm_campaign", campaign);
  return u.toString();
}
