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
