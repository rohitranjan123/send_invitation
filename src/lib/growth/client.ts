"use client";

import type { FunnelEvent } from "./store";

/** A random id kept in this browser, so funnel steps can be counted without cookies or sign-in. */
export function anonId(): string {
  try {
    let id = localStorage.getItem("anon-id");
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem("anon-id", id);
    }
    return id;
  } catch {
    return "anonymous-session";
  }
}

/** Record a funnel step (first-party only). Never blocks the page. */
export function track(event: FunnelEvent, props: Record<string, string | number> = {}) {
  try {
    const body = JSON.stringify({ anonId: anonId(), event, props });
    if (navigator.sendBeacon) navigator.sendBeacon("/api/track", new Blob([body], { type: "application/json" }));
    else fetch("/api/track", { method: "POST", body, headers: { "Content-Type": "application/json" }, keepalive: true });
  } catch {
    // analytics must never break the product
  }
}
