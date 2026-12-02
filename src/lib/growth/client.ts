"use client";

import type { FunnelEvent } from "./store";
import { readAttribution } from "@/lib/commerce/refClient";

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

const recent = new Map<string, number>();

/** Record a funnel step (first-party only). Never blocks the page. */
export function track(event: FunnelEvent, props: Record<string, string | number> = {}) {
  try {
    const source = readAttribution()?.source;
    const body = JSON.stringify({ anonId: anonId(), event, props: source && !("source" in props) ? { ...props, source } : props });
    // The same step twice within a second (a double click, or React's
    // development double-run of effects) counts once.
    const now = Date.now();
    if (now - (recent.get(body) ?? 0) < 1000) return;
    recent.set(body, now);
    if (navigator.sendBeacon) navigator.sendBeacon("/api/track", new Blob([body], { type: "application/json" }));
    else fetch("/api/track", { method: "POST", body, headers: { "Content-Type": "application/json" }, keepalive: true });
  } catch {
    // analytics must never break the product
  }
}
