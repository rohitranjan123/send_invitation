"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { Check, Loader2, MessageSquare, ThumbsUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Feedback } from "@/lib/invites/store";
import { SLIDE_DEFS, type Project } from "@/remotion/slides";
import type { Template } from "@/remotion/schema";

const SlideThumb = dynamic(() => import("@/components/editor/SlideThumb"), {
  ssr: false,
  loading: () => <div className="aspect-[9/16] w-full animate-pulse bg-stone-200" />,
});

/**
 * Family review room: relatives see each slide, leave a comment on any of
 * them, or say it looks good. The person making the invite sees it all in
 * the editor's Share window.
 */
export function ReviewRoom({ draftId, template, project, names }: { draftId: string; template: Template; project: Project; names: string }) {
  const [name, setName] = useState("");
  const [feedback, setFeedback] = useState<Feedback[]>([]);
  const [openSlide, setOpenSlide] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => fetch(`/api/feedback/${draftId}`).then((r) => r.json()).then(setFeedback), [draftId]);
  useEffect(() => {
    load();
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- remembered name lives in browser storage
      setName(localStorage.getItem("reviewer-name") ?? "");
    } catch {
      // ignore
    }
  }, [load]);

  async function send(slideId: string | null, approve: boolean) {
    if (!name.trim()) {
      setError("Please add your name first, so the family knows who said what.");
      document.getElementById("reviewer-name")?.focus();
      return;
    }
    setBusy(true);
    setError(null);
    try {
      localStorage.setItem("reviewer-name", name.trim());
    } catch {
      // ignore
    }
    const res = await fetch(`/api/feedback/${draftId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, slideId, text: approve ? text || "Looks good" : text, approve }),
    });
    setBusy(false);
    if (!res.ok) return setError("Couldn't send. Please try again.");
    setText("");
    setOpenSlide(null);
    load();
  }

  const approvals = feedback.filter((f) => f.approve);

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-8 px-5 py-10">
      <header className="flex flex-col items-center gap-3 text-center">
        <p className="text-xs font-semibold tracking-[0.3em] text-[#9b2335] uppercase">Draft for your review</p>
        <h1 className="font-display text-5xl text-stone-900">{names}</h1>
        <p className="max-w-md text-stone-600">Have a look at each slide. Leave a comment where something should change, or tell the family it looks good.</p>
        <label className="mt-2 flex items-center gap-2 text-sm text-stone-700">
          Your name
          <input
            id="reviewer-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={60}
            placeholder="e.g. Mummy, Raj chacha"
            className="h-10 w-56 rounded-full bg-white px-4 ring-1 ring-stone-900/15 outline-none focus:ring-2 focus:ring-[#b8860b]"
          />
        </label>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </header>

      <ol className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
        {project.slides.map((s, i) => {
          const comments = feedback.filter((f) => f.slideId === s.id && f.text);
          const open = openSlide === s.id;
          return (
            <li key={s.id} className="flex flex-col gap-2">
              <div className="overflow-hidden rounded-2xl ring-1 ring-black/10">
                <SlideThumb template={template} project={project} slide={s} watermark />
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium">
                  {i + 1}. {SLIDE_DEFS[s.type].label}
                </span>
                <button onClick={() => setOpenSlide(open ? null : s.id)} className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs text-stone-700 ring-1 ring-stone-900/15 hover:bg-white" aria-expanded={open}>
                  <MessageSquare className="size-3.5" aria-hidden /> {comments.length || "Comment"}
                </button>
              </div>
              {open && (
                <form
                  className="flex flex-col gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (text.trim()) send(s.id, false);
                  }}
                >
                  <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={400} placeholder="What should change here?" aria-label={`Comment on slide ${i + 1}`} className="rounded-xl bg-white p-3 text-sm ring-1 ring-stone-900/15 outline-none focus:ring-2 focus:ring-[#b8860b]" autoFocus />
                  <Button type="submit" size="sm" disabled={busy || !text.trim()}>
                    {busy ? <Loader2 className="animate-spin" /> : null} Send comment
                  </Button>
                </form>
              )}
              {comments.length > 0 && (
                <ul className="flex flex-col gap-1">
                  {comments.map((c) => (
                    <li key={c.id} className="rounded-xl bg-white px-3 py-2 text-xs text-stone-700 ring-1 ring-stone-900/5">
                      <span className="font-medium text-stone-900">{c.name}:</span> {c.text}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ol>

      <section className="flex flex-col items-center gap-3 rounded-3xl bg-white p-8 text-center ring-1 ring-stone-900/5">
        <p className="font-display text-3xl">Happy with it?</p>
        <Button size="lg" className="h-12 bg-emerald-700 px-6 text-white hover:bg-emerald-800" onClick={() => send(null, true)} disabled={busy}>
          <ThumbsUp /> Looks good to me
        </Button>
        {approvals.length > 0 && (
          <p className="flex items-center gap-1.5 text-sm text-emerald-800">
            <Check className="size-4" aria-hidden /> Approved by {approvals.map((a) => a.name).filter((v, i, arr) => arr.indexOf(v) === i).join(", ")}
          </p>
        )}
      </section>
    </main>
  );
}
