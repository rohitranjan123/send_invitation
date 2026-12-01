"use client";

/**
 * GET a JSON endpoint once, even when several components (or React's
 * development double-run of effects) ask for it at the same moment.
 * Callers that start within `ttlMs` of each other share one request.
 */
const cache = new Map<string, { at: number; promise: Promise<unknown> }>();

export function fetchJsonOnce<T>(url: string, ttlMs = 2000): Promise<T | null> {
  const hit = cache.get(url);
  if (hit && Date.now() - hit.at < ttlMs) return hit.promise as Promise<T | null>;
  const promise = fetch(url, { cache: "no-store" })
    .then((r) => (r.ok ? (r.json() as Promise<T>) : null))
    .catch(() => null);
  cache.set(url, { at: Date.now(), promise });
  return promise;
}

/** Forget a cached response, e.g. after signing in or out. */
export function forgetJson(url: string) {
  cache.delete(url);
}
