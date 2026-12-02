"use client";

import { useSyncExternalStore } from "react";
import { applySettings, DEFAULTS, type PublicSettings, type Settings } from "./live";

/**
 * Browser side of the settings: the page starts with the values the server
 * rendered with, then fetches the latest once. Components that show prices
 * or switchable features re-render when they arrive.
 */
let version = 0;
let ready = false;
const listeners = new Set<() => void>();
const bump = () => {
  version += 1;
  for (const l of listeners) l();
};

export function applyPublicSettings(s: PublicSettings) {
  applySettings({ ...(s as Omit<Settings, "admins">), admins: DEFAULTS.admins });
  ready = true;
  bump();
}

let fetched = false;
export function refreshSettings() {
  if (fetched) return;
  fetched = true;
  fetch("/api/settings/public", { cache: "no-store" })
    .then((r) => (r.ok ? r.json() : null))
    .then((s) => s && applyPublicSettings(s))
    .catch(() => {});
}

/** Re-render when settings change; true once the latest settings are in. */
export function useSettingsReady() {
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => version,
    () => 0,
  );
  return ready;
}

let booted = false;
/** Apply the server-rendered settings once, before the first paint. */
export function bootSettings(initial: PublicSettings) {
  if (booted || typeof window === "undefined") return;
  booted = true;
  applyPublicSettings(initial);
}
