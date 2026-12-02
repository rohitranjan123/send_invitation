"use client";

import { useEffect } from "react";
import type { PublicSettings } from "@/lib/settings/live";
import { bootSettings, refreshSettings } from "@/lib/settings/client";

/** Applies the server's settings in the browser before anything else uses them, then fetches the latest. */
export function SettingsBoot({ initial }: { initial: PublicSettings }) {
  bootSettings(initial);
  useEffect(() => {
    refreshSettings();
  }, []);
  return null;
}
