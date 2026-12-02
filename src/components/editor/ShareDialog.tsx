"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Link2, Loader2, MessageCircle, MessageSquare, Send, ThumbsUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { track } from "@/lib/growth/client";
import type { Feedback } from "@/lib/invites/store";
import type { MusicSettings } from "@/remotion/schema";
import type { Project } from "@/remotion/slides";

const CONSENT = "Send me my draft link and reminders about this invite. I can stop them any time.";

/**
 * Save the draft on the server, share its link with family, and optionally
 * get the link (and gentle reminders) by WhatsApp or email.
 */
export function ShareDialog({
  open,
  onOpenChange,
  templateId,
  format,
  project,
  music,
  draftId,
  onDraftId,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  templateId: string;
  format: "video" | "pdf" | "website";
  project: Project;
  music: MusicSettings | null;
  draftId: string | null;
  onDraftId: (id: string) => void;
}) {
  const [url, setUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [leadState, setLeadState] = useState<"idle" | "sending" | "done">("idle");
  const [leadError, setLeadError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback[]>([]);

  // Family feedback on this draft, from the review room.
  useEffect(() => {
    if (!open || !draftId) return;
    fetch(`/api/feedback/${draftId}`)
      .then((r) => (r.ok ? r.json() : []))
      .then(setFeedback)
      .catch(() => {});
  }, [open, draftId]);

  // Save (or update) the draft whenever the dialog opens.
  /* eslint-disable react-hooks/set-state-in-effect -- saving is a side effect of opening */
  useEffect(() => {
    if (!open) return;
    let live = true;
    setSaving(true);
    setError(null);
    fetch("/api/drafts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: draftId ?? undefined, templateId, format, project, music }),
    })
      .then(async (r) => {
        const body = await r.json();
        if (!r.ok) throw new Error(body.error ?? "Couldn't save the draft");
        if (!live) return;
        setUrl(body.url);
        onDraftId(body.id);
        track("draft_shared", { templateId });
      })
      .catch((e) => live && setError(e.message))
      .finally(() => live && setSaving(false));
    return () => {
      live = false;
    };
    // Save once per opening, with the project as it is now
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const reviewUrl = url ? url.replace(/\/d\/([A-Za-z0-9]+)$/, "/review/$1") : "";
  const shareText = reviewUrl ? `Have a look at our invitation draft and tell us what you think: ${reviewUrl}` : "";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Share your draft</DialogTitle>
          <DialogDescription>Send the link to family for their opinion, or keep it to come back later. Anyone with the link can open a copy.</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-2">
          <Label htmlFor="draft-link">
            <Link2 className="size-4" aria-hidden /> Draft link
          </Label>
          <div className="flex gap-2">
            <Input id="draft-link" readOnly value={saving ? "Saving…" : (url ?? "")} onFocus={(e) => e.target.select()} className="font-mono text-xs" />
            <Button
              variant="outline"
              disabled={!url}
              onClick={async () => {
                if (!url) return;
                await navigator.clipboard.writeText(url);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
            >
              {copied ? <Check /> : <Copy />} {copied ? "Copied" : "Copy"}
            </Button>
          </div>
          <span aria-live="polite" className="sr-only">
            {copied ? "Link copied" : ""}
          </span>
          {error && (
            <p role="alert" className="text-xs text-destructive">
              {error}
            </p>
          )}
          <a
            href={url ? `https://wa.me/?text=${encodeURIComponent(shareText)}` : undefined}
            target="_blank"
            rel="noopener noreferrer"
            aria-disabled={!url}
            className={`inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#25d366] text-sm font-medium text-white transition hover:brightness-95 ${url ? "" : "pointer-events-none opacity-50"}`}
          >
            {saving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <MessageCircle className="size-4" aria-hidden />} Ask family to review on WhatsApp
          </a>
          <p className="text-xs text-stone-500">They see every slide, comment on any of them, or press “Looks good”. Comments appear here.</p>
        </div>

        {feedback.length > 0 && (
          <section aria-labelledby="family-feedback" className="flex flex-col gap-2 rounded-xl bg-stone-50 p-3 ring-1 ring-stone-200">
            <h3 id="family-feedback" className="flex items-center gap-2 text-sm font-medium">
              <MessageSquare className="size-4" aria-hidden /> Family feedback ({feedback.length})
            </h3>
            <ul className="flex max-h-48 flex-col gap-1.5 overflow-y-auto">
              {[...feedback].reverse().map((f) => (
                <li key={f.id} className="text-sm">
                  {f.approve ? <ThumbsUp className="mr-1 inline size-3.5 text-emerald-700" aria-label="Approved" /> : null}
                  <span className="font-medium">{f.name}</span>
                  {f.slideId && <span className="text-xs text-stone-500"> on slide {project.slides.findIndex((s) => s.id === f.slideId) + 1 || "?"}</span>}: {f.text}
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="mt-2 border-t border-stone-200 pt-4">
          {leadState === "done" ? (
            <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900 ring-1 ring-emerald-200">Done. We&apos;ll send you the link, and a reminder or two before your event.</p>
          ) : (
            <form
              className="flex flex-col gap-3"
              onSubmit={async (e) => {
                e.preventDefault();
                if (!draftId) return;
                setLeadState("sending");
                setLeadError(null);
                const res = await fetch("/api/leads", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ draftId, name, phone, email, consent }),
                });
                const body = await res.json().catch(() => ({}));
                if (!res.ok) {
                  setLeadError(body.error ?? "Couldn't save your details");
                  setLeadState("idle");
                  return;
                }
                track("lead_captured", { templateId });
                setLeadState("done");
              }}
            >
              <p className="text-sm font-medium">Send me this link</p>
              <div className="grid gap-2 sm:grid-cols-2">
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" aria-label="Your name" maxLength={60} autoComplete="name" />
                <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="WhatsApp number" aria-label="WhatsApp number" inputMode="tel" autoComplete="tel" maxLength={20} />
              </div>
              <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email (optional)" aria-label="Email" type="email" autoComplete="email" maxLength={120} />
              <label className="flex items-start gap-2 text-xs text-stone-600">
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 accent-[#7a1230]" required />
                {CONSENT}
              </label>
              <Button type="submit" disabled={!draftId || !consent || (!phone && !email) || leadState === "sending"}>
                {leadState === "sending" ? <Loader2 className="animate-spin" /> : <Send />} Send me the link
              </Button>
              {leadError && (
                <p role="alert" className="text-xs text-destructive">
                  {leadError}
                </p>
              )}
            </form>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
