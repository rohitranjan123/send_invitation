"use client";

import { useEffect, useState } from "react";
import { ExternalLink, Globe, Loader2, RefreshCw, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { MusicSettings } from "@/remotion/schema";
import type { Project } from "@/remotion/slides";

type Live = { slug: string; manageKey: string; url: string; manageUrl: string };

/**
 * Create (or refresh) the live invite page: every function, maps, calendar
 * and RSVP on one link. Comes with the Website invite or the Event pack.
 */
export function PublishLive({ templateId, orderId, orderIds = [], project, music }: { templateId: string; orderId: string; orderIds?: string[]; project: Project; music: MusicSettings | null }) {
  const storeKey = `invite-live:${templateId}`;
  const [live, setLive] = useState<Live | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<"" | "created" | "updated">("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storeKey);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- the saved link lives in browser storage
      if (raw) setLive(JSON.parse(raw));
    } catch {
      // ignore
    }
  }, [storeKey]);

  async function publish() {
    setBusy(true);
    setError(null);
    setDone("");
    const res = await fetch("/api/invites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, orderIds, templateId, project, music, slug: live?.slug, manageKey: live?.manageKey }),
    });
    const body = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(body.error ?? "Couldn't publish");
    setDone(live ? "updated" : "created");
    setLive(body);
    try {
      localStorage.setItem(storeKey, JSON.stringify(body));
    } catch {
      // ignore
    }
  }

  return (
    <section aria-labelledby="live-title" className="flex flex-col gap-3 rounded-xl bg-gradient-to-br from-[#7a1230] to-[#4f0b1f] p-4 text-amber-50">
      <div className="flex items-start gap-3">
        <Globe className="mt-0.5 size-5 shrink-0 text-amber-200" aria-hidden />
        <div>
          <h3 id="live-title" className="font-medium">
            Your website invite
          </h3>
          <p className="text-xs text-amber-100/80">One link for guests: an opening animation, every function with directions and calendar, guest replies and a photo album.</p>
        </div>
      </div>
      {live ? (
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap gap-2">
            <a href={live.url} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-white px-3 text-sm font-medium text-stone-900 hover:bg-amber-50">
              <ExternalLink className="size-4" aria-hidden /> Guest page
            </a>
            <a href={live.manageUrl} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-white/15 px-3 text-sm font-medium text-white ring-1 ring-white/30 hover:bg-white/25">
              <Settings className="size-4" aria-hidden /> Guest list and replies
            </a>
            <Button size="sm" variant="ghost" className="h-9 text-amber-50 hover:bg-white/10 hover:text-white" onClick={publish} disabled={busy}>
              {busy ? <Loader2 className="animate-spin" /> : <RefreshCw />} Update with my latest changes
            </Button>
          </div>
          {done && (
            <p className="text-xs text-amber-200" role="status">
              {done === "created" ? "Your invite page is live. Open “Guest list and replies” to send each guest a personal link." : "Live page updated. Guests see the changes straight away."}
            </p>
          )}
          <p className="text-[11px] text-amber-100/70">Keep the guest list link private: anyone with it can see the replies.</p>
        </div>
      ) : (
        <Button onClick={publish} disabled={busy} className="h-10 bg-white text-stone-900 hover:bg-amber-50">
          {busy ? <Loader2 className="animate-spin" /> : <Globe />} Create my invite link
        </Button>
      )}
      {error && (
        <p role="alert" className="text-xs text-amber-200">
          {error}
        </p>
      )}
    </section>
  );
}
