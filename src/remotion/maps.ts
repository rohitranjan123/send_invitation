/**
 * Directions links for the map QR add-on. Lives with the video code (plain
 * relative imports) because the video renderer bundles it too.
 */

/** Only real Google Maps links are used as they are; anything else falls back to a search. */
export function safeMapLink(link: string | undefined) {
  const v = (link ?? "").trim();
  return /^https:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps|(www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+)\//i.test(v) ? v : "";
}

/** The host's own Maps link, or a search for the venue and address. */
export function directionsUrl(e: { mapLink?: string; venue?: string; address?: string }) {
  return safeMapLink(e.mapLink) || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([e.venue, e.address].filter(Boolean).join(", "))}`;
}
