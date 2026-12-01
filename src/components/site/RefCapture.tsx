"use client";

import { useEffect } from "react";
import { captureRefParams } from "@/lib/commerce/refClient";

/** Remembers ?ref= and ?credit= from any landing page. Renders nothing. */
export function RefCapture() {
  useEffect(() => {
    captureRefParams();
  }, []);
  return null;
}
