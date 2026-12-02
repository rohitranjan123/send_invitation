"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Download, FileText, Film, Loader2, MessageCircle } from "lucide-react";
import { CheckoutView } from "@/components/commerce/CheckoutView";
import { ReviewPrompt } from "@/components/commerce/ReviewPrompt";
import { PublishLive } from "@/components/invite/PublishLive";
import type { useOrder } from "@/components/commerce/useOrder";
import { Button, buttonVariants } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { track } from "@/lib/growth/client";
import type { MusicSettings } from "@/remotion/schema";
import type { Project } from "@/remotion/slides";

type Status = {
  stage: string;
  position?: number;
  progress: number;
  error?: string;
  downloadUrl: string | null;
};

const STAGE_LABEL: Record<string, string> = {
  queued: "Starting",
  bundling: "Preparing the template",
  "downloading-browser": "Downloading the renderer (first export only)",
  preparing: "Loading fonts",
  rendering: "Rendering",
  compressing: "Making the WhatsApp copy",
  done: "Ready",
  error: "Export failed",
};

/**
 * Download flow: unpaid invites go to checkout first (or a free watermarked
 * preview); paid ones render straight away without the watermark.
 */
export function ExportPanel({
  templateId,
  project,
  music,
  format = "mp4",
  orderState,
  draftId,
}: {
  templateId: string;
  project: Project;
  music: MusicSettings | null;
  format?: "mp4" | "pdf";
  orderState: ReturnType<typeof useOrder>;
  draftId?: string | null;
}) {
  const kind = format === "pdf" ? "PDF" : "video";
  const unlocked = orderState.unlocks(format === "pdf" ? "pdf" : "video");
  const [view, setView] = useState<"checkout" | "export">(unlocked ? "export" : "checkout");
  const [pdfKind, setPdfKind] = useState<"pdf-vector" | "pdf">("pdf-vector");
  const [jobId, setJobId] = useState<string | null>(null);
  const [status, setStatus] = useState<Status | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);
  // A new version after purchase uses one of the included edits; ask first.
  const [confirmEdit, setConfirmEdit] = useState<{ left: number; allowed: number } | null>(null);
  const edits = orderState.order?.edits;
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!jobId) return;
    const poll = async () => {
      const res = await fetch(`/api/render/${jobId}`, { cache: "no-store" });
      if (!res.ok) return;
      const next = (await res.json()) as Status;
      setStatus(next);
      if (next.stage === "done" || next.stage === "error") {
        if (timer.current) clearInterval(timer.current);
        if (next.stage === "done") track("export_done", { templateId, format, paid: unlocked ? 1 : 0 });
      }
    };
    poll();
    timer.current = setInterval(poll, 1000);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [jobId, templateId, format, unlocked]);

  const running = !!status && status.stage !== "done" && status.stage !== "error";
  const events = new Set(project.slides.filter((s) => s.type === "event").map((s) => s.eventType)).size;

  async function start(agreed = false) {
    setRequestError(null);
    setConfirmEdit(null);
    setStatus({ stage: "queued", progress: 0, downloadUrl: null });
    const res = await fetch("/api/render", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        templateId,
        project,
        music: format === "pdf" ? null : music,
        format: format === "pdf" ? pdfKind : "mp4",
        orderId: unlocked ? orderState.order?.id : undefined,
        confirmEdit: agreed || undefined,
      }),
    });
    const body = await res.json();
    if (body.edits) orderState.setEdits(body.edits);
    if (res.status === 409 && body.needsConfirm) {
      setStatus(null);
      setConfirmEdit({ left: body.edits.left, allowed: body.edits.allowed });
      return;
    }
    if (!res.ok) {
      setStatus(null);
      setRequestError(body.error ?? "Could not start the export");
      return;
    }
    setJobId(body.jobId);
  }

  if (view === "checkout" && !unlocked) {
    return (
      <CheckoutView
        templateId={templateId}
        format={format === "pdf" ? "pdf" : "video"}
        eventCount={events}
        draftId={draftId ?? undefined}
        onPaid={(o) => {
          track("payment_success", { templateId, plan: o.plan });
          orderState.remember(o);
          setView("export");
        }}
        onFreePreview={() => setView("export")}
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {unlocked ? (
        <p className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900 ring-1 ring-emerald-200">
          <CheckCircle2 className="size-4 shrink-0" aria-hidden />
          <span>
            Paid. Your {kind} downloads without a watermark.{" "}
            {edits ? (
              <span className="font-medium">
                Changes left: {edits.left} of {edits.allowed}.
              </span>
            ) : (
              <span>Includes 3 rounds of changes.</span>
            )}{" "}
            Downloading a version again is always free.
          </span>
        </p>
      ) : (
        <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">
          Free preview with a watermark.{" "}
          <button className="font-medium underline underline-offset-2" onClick={() => setView("checkout")}>
            Remove the watermark
          </button>
        </p>
      )}

      {format === "pdf" && (
        <div className="grid gap-2" role="radiogroup" aria-label="PDF type">
          {(
            [
              ["pdf-vector", "Print-ready PDF", "Selectable text, sharp at any size, fonts embedded. Best for printing."],
              ["pdf", "Image PDF", "Each page is a high-resolution picture. Looks identical everywhere."],
            ] as const
          ).map(([value, title, desc]) => (
            <button
              key={value}
              role="radio"
              aria-checked={pdfKind === value}
              onClick={() => setPdfKind(value)}
              disabled={running}
              className={`rounded-lg p-3 text-left ring-1 transition ${pdfKind === value ? "bg-stone-900 text-white ring-stone-900" : "bg-white ring-stone-200 hover:bg-stone-50"}`}
            >
              <span className="block text-sm font-medium">{title}</span>
              <span className={`block text-xs ${pdfKind === value ? "text-stone-300" : "text-stone-500"}`}>{desc}</span>
            </button>
          ))}
        </div>
      )}

      {confirmEdit && (
        <div role="alertdialog" aria-labelledby="edit-confirm-title" className="flex flex-col gap-3 rounded-xl bg-amber-50 p-4 ring-1 ring-amber-300">
          <p id="edit-confirm-title" className="text-sm text-amber-950">
            <span className="font-medium">This is a changed version, so it uses 1 of your {confirmEdit.allowed} rounds of changes.</span> You&apos;ll have{" "}
            {confirmEdit.left - 1} left afterwards. Please check every name, date and detail first.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => start(true)} className="bg-stone-900 text-white hover:bg-stone-800">
              Use 1 change and create
            </Button>
            <Button variant="outline" onClick={() => setConfirmEdit(null)}>
              Keep checking
            </Button>
          </div>
        </div>
      )}

      {status?.stage !== "done" && !confirmEdit && (
        <Button onClick={() => start()} disabled={running} size="lg" className="h-11">
          {running ? <Loader2 className="animate-spin" /> : format === "pdf" ? <FileText /> : <Film />}
          {running ? "Creating your file…" : `Create ${unlocked ? "" : "preview "}${kind}`}
        </Button>
      )}

      {status && (
        <div className="flex flex-col gap-2" aria-live="polite">
          {running && (
            <>
              <div className="flex items-center text-xs text-muted-foreground">
                <span>{STAGE_LABEL[status.stage] ?? status.stage}</span>
                <span className="ml-auto tabular-nums">{Math.round(status.progress * 100)}%</span>
              </div>
              <Progress value={Math.round(status.progress * 100)} aria-label="Export progress" />
            </>
          )}
          {status.stage === "done" && status.downloadUrl && (
            <div className="grid gap-2">
              <a href={status.downloadUrl} className={buttonVariants({ size: "lg", className: "h-11" })}>
                <Download /> Download {format === "pdf" ? "PDF" : "HD video (1080p)"}
              </a>
              {format === "mp4" && (
                <a href={`${status.downloadUrl}?variant=whatsapp`} className={buttonVariants({ variant: "outline", size: "lg", className: "h-11" })}>
                  <MessageCircle /> Download WhatsApp size (720p, smaller file)
                </a>
              )}
              <button className="text-xs text-stone-500 underline-offset-4 hover:underline" onClick={() => setStatus(null)}>
                Made changes? Create it again
              </button>
            </div>
          )}
          {status.stage === "error" && <pre className="max-h-32 overflow-auto rounded-md bg-muted p-2 text-[11px] whitespace-pre-wrap">{status.error}</pre>}
        </div>
      )}
      {requestError && (
        <p role="alert" className="text-xs text-destructive">
          {requestError}
        </p>
      )}

      {unlocked && orderState.order && <PublishLive templateId={templateId} orderId={orderState.order.id} project={project} music={format === "pdf" ? null : music} />}

      {status?.stage === "done" && unlocked && orderState.order && <ReviewPrompt orderId={orderState.order.id} occasion={project.occasion} />}
    </div>
  );
}
