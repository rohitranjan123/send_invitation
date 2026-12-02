"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { OCCASION_IDS, type OccasionId } from "@/remotion/occasions";
import { LANGUAGE_CODES, type LanguageCode } from "@/remotion/i18n";
import type { CatalogItem } from "@/lib/catalog/shared";
import { FEATURES } from "@/lib/settings/live";
import type { StartPreset } from "./StartFlow";

const StartFlow = dynamic(() => import("./StartFlow").then((m) => m.StartFlow), { ssr: false, loading: () => <Loading /> });

const EVENT = "open-start";

/** Open the start window from anywhere (a button, a banner, a link handler). */
export function openStart(preset: StartPreset = {}) {
  window.dispatchEvent(new CustomEvent<StartPreset>(EVENT, { detail: preset }));
}

function Loading() {
  return (
    <div className="flex h-64 items-center justify-center text-stone-500">
      <Loader2 className="size-6 animate-spin" aria-hidden /> <span className="sr-only">Loading designs</span>
    </div>
  );
}

let templatesCache: Promise<CatalogItem[]> | null = null;
const loadTemplates = () => (templatesCache ??= fetch("/api/templates").then((r) => (r.ok ? r.json() : [])));

/** Read a preset from a link such as /?start=1&occasion=wedding&format=video&lang=hi&t=rang-mahal. */
function presetFromQuery(q: URLSearchParams): StartPreset {
  const occ = q.get("occasion");
  const lang = q.get("lang");
  const fmt = q.get("format");
  return {
    ...(occ && (OCCASION_IDS as readonly string[]).includes(occ) ? { occasion: occ as OccasionId } : {}),
    ...(lang && (LANGUAGE_CODES as readonly string[]).includes(lang) ? { language: lang as LanguageCode } : {}),
    ...(fmt === "video" || fmt === "pdf" || fmt === "website" ? { format: fmt } : {}),
    ...(q.get("t") ? { templateId: q.get("t")! } : {}),
    ...(q.get("custom") === "1" ? { custom: true } : {}),
  };
}

/* Gentle nudge for visitors who scroll and read without starting. */
const NUDGE_KEY = "start-nudge-at";
const NUDGE_EVERY_DAYS = 3;
const NUDGE_PAGES = ["/", "/faq", "/about"];

/**
 * The start window, mounted once for the whole site. Opens from buttons,
 * from ?start=1 links (ads, shares, reminders), and now and then by itself
 * for a reader who has scrolled a good way down without starting: at most
 * once every 3 days, never while another window is open.
 */
export function StartModal() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [preset, setPreset] = useState<StartPreset>({});
  const [templates, setTemplates] = useState<CatalogItem[] | null>(null);
  const [round, setRound] = useState(0); // fresh flow each time it opens
  const started = useRef(false);

  const show = useCallback((p: StartPreset) => {
    setPreset(p);
    setRound((r) => r + 1);
    setOpen(true);
    started.current = true;
    loadTemplates().then(setTemplates);
  }, []);

  // Buttons anywhere on the site.
  useEffect(() => {
    const onOpen = (e: Event) => show((e as CustomEvent<StartPreset>).detail ?? {});
    window.addEventListener(EVENT, onOpen);
    return () => window.removeEventListener(EVENT, onOpen);
  }, [show]);

  // Links: ?start=1 (and the old /start page, which redirects here).
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.get("start") !== "1") return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the link's query only exists in the browser
    show(presetFromQuery(q));
    q.delete("start");
    const rest = q.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${rest ? `?${rest}` : ""}${window.location.hash}`);
  }, [show]);

  // The occasional nudge for readers.
  useEffect(() => {
    if (!NUDGE_PAGES.includes(pathname) || !FEATURES.scrollNudge) return;
    let last = 0;
    try {
      last = Number(localStorage.getItem(NUDGE_KEY) ?? 0);
    } catch {
      return;
    }
    if (Date.now() - last < NUDGE_EVERY_DAYS * 86_400_000) return;
    // Only some visits qualify, so it never feels routine.
    if (Math.random() > 0.6) return;
    const arrived = Date.now();
    const onScroll = () => {
      const depth = (window.scrollY + window.innerHeight) / document.documentElement.scrollHeight;
      if (started.current || depth < 0.4 || Date.now() - arrived < 20_000) return;
      if (document.querySelector('[role="dialog"]')) return;
      window.removeEventListener("scroll", onScroll);
      try {
        localStorage.setItem(NUDGE_KEY, String(Date.now()));
      } catch {
        // ignore
      }
      show({});
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname, show]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-h-[94vh] overflow-y-auto bg-[#fbf7f1] p-5 sm:max-w-5xl sm:p-8">
        <DialogTitle className="sr-only">Start your invitation</DialogTitle>
        <DialogDescription className="sr-only">Choose what to make, the occasion and a design. Free to try.</DialogDescription>
        {templates ? <StartFlow key={round} catalog={templates} preset={preset} onNavigate={() => setOpen(false)} /> : <Loading />}
      </DialogContent>
    </Dialog>
  );
}

/** A button that opens the start window (a link to ?start=1 without JavaScript). */
export function StartButton({ preset, className, children }: { preset?: StartPreset; className?: string; children: React.ReactNode }) {
  const href = `/?start=1${preset?.occasion ? `&occasion=${preset.occasion}` : ""}${preset?.format ? `&format=${preset.format}` : ""}${preset?.custom ? "&custom=1" : ""}`;
  return (
    <a
      href={href}
      className={className}
      onClick={(e) => {
        e.preventDefault();
        openStart(preset);
      }}
    >
      {children}
    </a>
  );
}
