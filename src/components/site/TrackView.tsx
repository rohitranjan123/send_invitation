"use client";

import { useEffect } from "react";
import { track } from "@/lib/growth/client";
import type { FunnelEvent } from "@/lib/growth/store";

/** Records one page view for the funnel. */
export function TrackView({ event }: { event: FunnelEvent }) {
  useEffect(() => track(event), [event]);
  return null;
}
