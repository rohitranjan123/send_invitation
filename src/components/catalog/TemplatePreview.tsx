"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Check, Copy, FileText, Film, Globe, Heart, Loader2, MessageCircle, Share2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { PriceTag } from "@/components/commerce/PriceTag";
import { FORMAT_LABEL, type Format } from "@/lib/catalog/shared";
import { LIMITS } from "@/lib/commerce/config";
import { FEATURES as SWITCHES } from "@/lib/settings/live";
import { defaultProject } from "@/remotion/build";
import type { Template } from "@/remotion/schema";
import { useTemplateStats } from "./useTemplateStats";
import { AddToCart } from "@/components/cart/CartButton";
import { shareLink } from "@/lib/commerce/refClient";

const VideoPreview = dynamic(() => import("@/components/start/StartPreview"), { ssr: false, loading: () => <div className="aspect-[9/16] w-full animate-pulse bg-stone-200" /> });
const SlideThumb = dynamic(() => import("@/components/editor/SlideThumb"), { ssr: false, loading: () => <div className="aspect-[5/7] w-full animate-pulse bg-stone-200" /> });

const EVENT = "open-template-preview";
type Open = { id: string; format: Format };

/** Open the preview window for a design from anywhere. */
export function openTemplatePreview(id: string, format: Format) {
  window.dispatchEvent(new CustomEvent<Open>(EVENT, { detail: { id, format } }));
}

const FEATURES: Record<Format, string[]> = {
  video: ["Edit online and preview free", "HD and WhatsApp-size video", `${LIMITS.freeEdits} rounds of changes after purchase`, "Music you can trim"],
  pdf: ["Edit online and preview free", "Print-ready and image PDF", `${LIMITS.freeEdits} rounds of changes after purchase`, "Share on WhatsApp or print"],
  website: ["Opening doors, scroll effects, music", "Guests reply if they're coming; maps and calendar", "Personal links for each guest", "Update details any time"],
};

/** The template preview window: the design itself, likes and shares, price and the way into the editor. */
export function TemplatePreviewHost() {
  const [open, setOpen] = useState<Open | null>(null);
  const [template, setTemplate] = useState<Template | null>(null);
  const [copied, setCopied] = useState(false);
  const { stats, like, shared } = useTemplateStats(open ? [open.id] : []);

  useEffect(() => {
    const onOpen = (e: Event) => {
      const d = (e as CustomEvent<Open>).detail;
      setTemplate(null);
      setOpen(d);
      fetch(`/api/templates/${d.id}`)
        .then((r) => (r.ok ? r.json() : null))
        .then(setTemplate)
        .catch(() => {});
    };
    window.addEventListener(EVENT, onOpen);
    return () => window.removeEventListener(EVENT, onOpen);
  }, []);

  const s = open ? stats[open.id] : undefined;
  const pageUrl = open ? `${typeof window !== "undefined" ? window.location.origin : ""}/templates/${open.id}` : "";
  // Shared links are tagged, so the dashboard shows which shares bring visitors and buyers.
  const tagged = (source: string) => (open && typeof window !== "undefined" ? shareLink(pageUrl, source, "share", `template-${open.id}`) : pageUrl);

  const share = useCallback(async () => {
    if (!open || !template) return;
    const text = `${template.name}: an invitation design on Invite Studio`;
    try {
      if (navigator.share) {
        await navigator.share({ title: template.name, text, url: tagged("native-share") });
        shared(open.id);
        return;
      }
    } catch {
      return; // cancelled
    }
    await navigator.clipboard.writeText(tagged("copy-link"));
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
    shared(open.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- tagged follows open
  }, [open, template, pageUrl, shared]);

  const project = template ? defaultProject(template, template.occasions[0]) : null;
  const f = open?.format ?? "video";

  return (
    <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
      <DialogContent className="max-h-[94vh] overflow-y-auto bg-[#fbf7f1] p-0 sm:max-w-5xl">
        <DialogTitle className="sr-only">{template ? `Preview of ${template.name}` : "Template preview"}</DialogTitle>
        <DialogDescription className="sr-only">Preview the design, like or share it, and start editing.</DialogDescription>
        {!template || !project || !open ? (
          <div className="flex h-80 items-center justify-center text-stone-500">
            <Loader2 className="size-6 animate-spin" aria-hidden />
          </div>
        ) : (
          <div className="grid gap-6 p-5 sm:p-8 md:grid-cols-[1.3fr_1fr]">
            {/* The design */}
            <div className="min-w-0">
              {f === "pdf" ? (
                <ul className="flex snap-x gap-3 overflow-x-auto pb-2" aria-label="Pages">
                  {project.slides.map((sl, i) => (
                    <li key={sl.id} className="w-[46%] shrink-0 snap-start overflow-hidden rounded-md bg-white shadow-lg ring-1 ring-black/10 sm:w-[40%]">
                      <SlideThumb template={template} project={project} slide={sl} watermark />
                      <span className="sr-only">Page {i + 1}</span>
                    </li>
                  ))}
                </ul>
              ) : f === "website" ? (
                <div className="mx-auto w-full max-w-[320px] overflow-hidden rounded-[28px] bg-white shadow-2xl ring-8 ring-stone-900">
                  <iframe title={`${template.name} website preview`} src={`/site-preview/${template.id}?sample=1`} className="aspect-[9/17] w-full" />
                </div>
              ) : (
                <div className="mx-auto w-full max-w-[320px] overflow-hidden rounded-[28px] bg-black shadow-2xl ring-8 ring-stone-900">
                  <VideoPreview template={template} project={project} />
                </div>
              )}
            </div>

            {/* Details */}
            <div className="flex flex-col gap-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold tracking-[0.2em] text-[#9b2335] uppercase">{FORMAT_LABEL[f]} invitation</p>
                  <h2 className="font-display text-4xl text-stone-900">{template.name}</h2>
                </div>
                <div className={`flex gap-2 ${SWITCHES.likes ? "" : "hidden"}`}>
                  <button
                    onClick={() => like(open.id)}
                    aria-pressed={!!s?.liked}
                    aria-label={s?.liked ? "Unlike" : "Like"}
                    className={`flex h-10 items-center gap-1.5 rounded-full px-3 text-sm ring-1 transition ${s?.liked ? "bg-rose-50 text-rose-700 ring-rose-200" : "bg-white text-stone-700 ring-stone-900/10 hover:bg-stone-50"}`}
                  >
                    <Heart className={`size-4 ${s?.liked ? "fill-current" : ""}`} aria-hidden /> {s?.likes ?? 0}
                  </button>
                  <button onClick={share} aria-label="Share" className="flex h-10 items-center gap-1.5 rounded-full bg-white px-3 text-sm text-stone-700 ring-1 ring-stone-900/10 hover:bg-stone-50">
                    {copied ? <Check className="size-4" aria-hidden /> : <Share2 className="size-4" aria-hidden />} {s?.shares ?? 0}
                  </button>
                </div>
              </div>
              <p className="text-stone-600">{template.description}</p>
              {template.formats.length > 1 && (
                <div role="radiogroup" aria-label="Format" className="inline-flex self-start rounded-full bg-white p-1 ring-1 ring-stone-900/10">
                  {template.formats.map((x) => {
                    const Icon = x === "video" ? Film : x === "pdf" ? FileText : Globe;
                    return (
                      <button
                        key={x}
                        role="radio"
                        aria-checked={f === x}
                        onClick={() => setOpen({ ...open, format: x })}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium ${f === x ? "bg-stone-900 text-white" : "text-stone-600 hover:text-stone-900"}`}
                      >
                        <Icon className="size-4" aria-hidden /> {FORMAT_LABEL[x]}
                      </button>
                    );
                  })}
                </div>
              )}
              <ul className="flex flex-col gap-1.5 text-sm text-stone-700">
                {FEATURES[f].map((x) => (
                  <li key={x} className="flex items-center gap-2">
                    <Check className="size-4 text-emerald-700" aria-hidden /> {x}
                  </li>
                ))}
              </ul>
              <p className="text-2xl text-stone-900">
                <PriceTag templateId={template.id} item={f} size="lg" showEnds />
              </p>
              <div className="flex flex-wrap gap-2">
                <Link
                  href={`/editor/${template.id}?format=${f}`}
                  className="inline-flex h-12 items-center justify-center rounded-full bg-gradient-to-br from-[#9b2335] to-[#6b1020] px-6 font-medium text-amber-50 shadow-[0_12px_30px_-12px_rgba(107,16,32,0.7)] hover:brightness-110"
                >
                  Edit this template
                </Link>
<AddToCart templateId={template.id} name={template.name} plan={f} className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-white px-5 font-medium text-stone-800 ring-1 ring-stone-900/15 hover:bg-stone-50" />
                <Link href={`/templates/${template.id}`} className="inline-flex h-12 items-center justify-center rounded-full px-3 font-medium text-stone-600 underline-offset-4 hover:underline">
                  View details
                </Link>
              </div>
              <div className="flex flex-wrap gap-2 text-sm">
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(`Look at this invitation design: ${template.name} ${tagged("whatsapp")}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => shared(open.id)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#25d366] px-3 py-1.5 font-medium text-white hover:brightness-95"
                >
                  <MessageCircle className="size-4" aria-hidden /> Send to family
                </a>
                <button
                  onClick={async () => {
                    await navigator.clipboard.writeText(tagged("copy-link"));
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1500);
                    shared(open.id);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-stone-700 ring-1 ring-stone-900/10 hover:bg-stone-50"
                >
                  {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />} {copied ? "Link copied" : "Copy link"}
                </button>
              </div>
              <p className="text-xs text-stone-500">Free to edit and preview with your own names. Pay only when you download or publish. Prices include GST.</p>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
