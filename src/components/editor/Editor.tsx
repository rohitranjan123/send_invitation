"use client";

import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import type { PlayerRef } from "@remotion/player";
import { ArrowLeft, Check, ChevronLeft, ChevronRight, Copy, Download, Eye, FileText, Film, Globe, Layers, Music2, Pencil, Settings2, Share2, X } from "lucide-react";
import { MusicPanel, initialMusic, type MusicState } from "@/components/music/MusicPanel";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { OCCASIONS } from "@/remotion/occasions";
import { slideValues } from "@/remotion/build";
import type { MusicTrack } from "@/lib/music/types";
import { defaultProject, slideDuration, slideStarts, totalDuration } from "@/remotion/build";
import { getFontSet } from "@/remotion/fonts";
import { LANGUAGES, type EventType } from "@/remotion/i18n";
import type { OccasionId } from "@/remotion/occasions";
import type { InvitationProps, Template } from "@/remotion/schema";
import { newSlide, SLIDE_DEFS, type Project, type Slide, type SlideType } from "@/remotion/slides";

const SLIDE_LABEL = Object.fromEntries(Object.entries(SLIDE_DEFS).map(([k, v]) => [k, v.label])) as Record<SlideType, string>;
import { AddSlideDialog } from "./AddSlideDialog";
import { AccountButton } from "@/components/auth/AccountButton";
import { useOrder } from "@/components/commerce/useOrder";
import { WhatsAppHelp } from "@/components/site/WhatsAppHelp";
import { track } from "@/lib/growth/client";
import { ShareDialog } from "./ShareDialog";
import { inr } from "@/lib/commerce/config";
import { pricesFor } from "@/lib/commerce/prices";
import { PriceTag } from "@/components/commerce/PriceTag";
import { slideTypesOf } from "@/remotion/schema";
import { projectSchema } from "@/remotion/slides";
import { ExportPanel } from "./ExportPanel";
import { SetupPanel } from "./SetupPanel";
import { SlideForm } from "./SlideForm";
import { SlideList } from "./SlideList";
import { PreviewShield } from "./PreviewShield";
import { SlidePhotos } from "./photos/SlidePhotos";
import { useVoiceInput } from "./useVoiceInput";

const SlideThumb = dynamic(() => import("./SlideThumb"), {
  ssr: false,
  loading: () => <div className="aspect-[9/16] w-full animate-pulse bg-stone-200" />,
});

const PreviewPlayer = dynamic(() => import("./PreviewPlayer"), {
  ssr: false,
  loading: () => <div className="aspect-[9/16] w-full animate-pulse bg-stone-800" />,
});

type Tab = "setup" | "slides" | "music";

export function Editor({
  template,
  format = "video",
  occasion,
  draftId: sharedDraftId,
  quick = false,
}: {
  template: Template;
  format?: "video" | "pdf" | "website";
  occasion?: OccasionId;
  draftId?: string;
  quick?: boolean;
}) {
  const isPdf = format === "pdf";
  const isSite = format === "website";
  const noun = isPdf ? "Page" : "Slide";
  const kindLabel = isPdf ? "PDF" : isSite ? "website invite" : "video";
  const [project, setProject] = useState<Project>(() => defaultProject(template, occasion));
  const [tab, setTab] = useState<Tab>("slides");
  const [activeId, setActiveId] = useState<string>(() => project.slides[0].id);
  const [previewAll, setPreviewAll] = useState(false);
  const [confirmDuplicate, setConfirmDuplicate] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [readyBanner, setReadyBanner] = useState(quick);
  const playerRef = useRef<PlayerRef>(null);
  const formRef = useRef<HTMLDivElement>(null);
  const voice = useVoiceInput();

  // Typing stays snappy; the preview catches up a moment later.
  const deferredProject = useDeferredValue(project);

  /* ---------------- music ---------------- */
  const [tracks, setTracks] = useState<MusicTrack[]>([]);
  const [music, setMusic] = useState<MusicState>(null);
  const deferredMusic = useDeferredValue(music);
  const videoSeconds = totalDuration(template, project) / template.fps;
  const initialSeconds = useRef(videoSeconds);

  useEffect(() => {
    if (isPdf) return; // PDFs have no music
    let live = true;
    fetch("/music/library.json")
      .then((r) => (r.ok ? r.json() : []))
      .then((list: MusicTrack[]) => {
        if (!live) return;
        setTracks(list);
        const def = template.defaultMusic && list.find((t) => t.id === template.defaultMusic!.trackId);
        if (def) setMusic(initialMusic(def, initialSeconds.current, template.defaultMusic!.start));
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [template, isPdf]);

  const musicSettings = useMemo(() => {
    if (!deferredMusic) return null;
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { track, ...settings } = deferredMusic;
    return settings;
  }, [deferredMusic]);

  /* ---------------- purchase and drafts ---------------- */
  const orderState = useOrder(template.id);
  const paid = orderState.unlocks(isSite ? "website" : isPdf ? "pdf" : "video");
  const eventCount = new Set(project.slides.filter((s) => s.type === "event").map((s) => s.eventType)).size;
  const draftKey = `invite-draft:${template.id}:${format}`;
  const [draftLoaded, setDraftLoaded] = useState(false);
  const [serverDraftId, setServerDraftId] = useState<string | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  // Phones and tablets: the preview opens as a full sheet from a floating button.
  const [previewOpen, setPreviewOpen] = useState(false);
  const mobilePlayerRef = useRef<PlayerRef>(null);
  const [nudgeShown, setNudgeShown] = useState(false);
  const edits = useRef(0);

  // Restore the last draft for this design (or the one the guided start made).
  // Browser storage only exists after hydration, hence setState in an effect.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    track("editor_open", { templateId: template.id, format });
    // A shared link (/d/<id>) wins over what this browser saved.
    if (sharedDraftId) {
      fetch(`/api/drafts/${sharedDraftId}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          const parsed = d ? projectSchema.safeParse(d.project) : null;
          if (parsed?.success) {
            setProject(parsed.data);
            setActiveId(parsed.data.slides[0].id);
          }
        })
        .finally(() => setDraftLoaded(true));
      return;
    }
    try {
      const raw = localStorage.getItem(draftKey);
      const parsed = raw ? projectSchema.safeParse(JSON.parse(raw)) : null;
      if (parsed?.success && (!occasion || parsed.data.occasion === occasion)) {
        setProject(parsed.data);
        setActiveId(parsed.data.slides[0].id);
      } else {
        // First visit to this design: start with the basics (names, language, fonts).
        setTab("setup");
      }
      setServerDraftId(localStorage.getItem(`${draftKey}:id`));
    } catch {
      // Storage unavailable: start fresh
    }
    setDraftLoaded(true);
  }, [draftKey, occasion, sharedDraftId, template.id, format]);
  /* eslint-enable react-hooks/set-state-in-effect */

  // After a few minutes of real editing, offer (once) to keep a link to the draft.
  useEffect(() => {
    if (!draftLoaded) return;
    edits.current += 1;
    if (edits.current === 8 && !serverDraftId) {
      const t = setTimeout(() => {
        try {
          if (sessionStorage.getItem("save-nudge")) return;
          sessionStorage.setItem("save-nudge", "1");
        } catch {
          // ignore
        }
        setNudgeShown(true);
      }, 90_000);
      return () => clearTimeout(t);
    }
  }, [project, draftLoaded, serverDraftId]);

  // Autosave, so nothing is lost on reload.
  useEffect(() => {
    if (!draftLoaded) return;
    const t = setTimeout(() => {
      try {
        localStorage.setItem(draftKey, JSON.stringify(project));
        setSavedAt(Date.now());
      } catch {
        // ignore
      }
    }, 400);
    return () => clearTimeout(t);
  }, [project, draftKey, draftLoaded]);

  // The website preview (another page) reads the chosen music from here.
  useEffect(() => {
    if (!isSite) return;
    try {
      localStorage.setItem(`${draftKey}:music`, JSON.stringify(musicSettings ?? null));
    } catch {
      // ignore
    }
  }, [isSite, draftKey, musicSettings]);

  const inputProps = useMemo<InvitationProps>(
    () => ({ template, project: deferredProject, music: musicSettings, watermark: !paid, mapQr: orderState.unlocks("mapQr") ? "on" : paid ? null : "preview" }),
    [template, deferredProject, musicSettings, paid, orderState],
  );

  /* ---------------- slides ---------------- */
  const slideIndex = Math.max(0, project.slides.findIndex((s) => s.id === activeId));
  const activeSlide = project.slides[slideIndex];
  // The loop must be worked out from the same (deferred) project the Player
  // is showing. Using the newest one meant that, right after adding or
  // duplicating a slide, the loop could point past the end of the Player's
  // shorter video; seeking there and back fired endlessly and crashed with
  // "Maximum update depth exceeded".
  const previewIndex = Math.max(0, deferredProject.slides.findIndex((s) => s.id === activeId));
  const previewSlide = deferredProject.slides[previewIndex];
  const starts = useMemo(() => slideStarts(template, deferredProject), [template, deferredProject]);
  // Loop only the frames where this slide is fully on screen, skipping the
  // cross-fades with its neighbours (which made switching look like a flicker).
  const overlap = template.transitionFrames;
  const loop: [number, number] | null =
    tab === "slides" && !previewAll && previewSlide
      ? [
          starts[previewIndex] + (previewIndex > 0 ? overlap : 0),
          starts[previewIndex] + slideDuration(template, previewSlide) - 1 - (previewIndex < deferredProject.slides.length - 1 ? overlap : 0),
        ]
      : null;

  const selectSlide = useCallback((id: string) => {
    setActiveId(id);
    formRef.current?.scrollTo({ top: 0 });
  }, []);

  const updateSlide = useCallback((slide: Slide) => {
    setProject((p) => ({ ...p, slides: p.slides.map((s) => (s.id === slide.id ? slide : s)) }));
  }, []);

  /** Move a slide to a new position, always on the latest slides. */
  const moveSlide = useCallback((id: string, to: number) => {
    setProject((p) => {
      const from = p.slides.findIndex((s) => s.id === id);
      if (from < 0 || to < 0 || to >= p.slides.length || from === to) return p;
      const slides = [...p.slides];
      const [moved] = slides.splice(from, 1);
      slides.splice(to, 0, moved);
      return { ...p, slides };
    });
  }, []);

  const duplicateSlide = () => {
    const copy = { ...newSlide(activeSlide.type, activeSlide.eventType), values: { ...activeSlide.values } };
    setProject((p) => {
      const slides = [...p.slides];
      slides.splice(slideIndex + 1, 0, copy);
      return { ...p, slides };
    });
    selectSlide(copy.id);
  };

  const steps: { id: Tab; label: string; hint: string; icon: React.ReactNode }[] = [
    { id: "setup", label: "Basics", hint: "Names, language, fonts and colours for the whole invite", icon: <Settings2 /> },
    { id: "slides", label: isPdf ? "Pages" : "Slides", hint: "Each function, its date, venue and message", icon: isPdf ? <FileText /> : <Layers /> },
    ...(isPdf ? [] : [{ id: "music" as Tab, label: "Music", hint: "Pick a song, trim it and set the fades", icon: <Music2 /> }]),
  ];
  const stepIndex = steps.findIndex((st) => st.id === tab);
  const openExport = () => {
    setExportOpen(true);
    if (!paid) track("checkout_open", { templateId: template.id, format });
  };

  const addSlide = (type: SlideType, eventType: EventType) => {
    const slide = newSlide(type, eventType);
    setProject((p) => {
      const slides = [...p.slides];
      slides.splice(slideIndex + 1, 0, slide);
      return { ...p, slides };
    });
    selectSlide(slide.id);
  };

  const lang = LANGUAGES[project.language];
  const fontSet = getFontSet(project.language, project.fontSet);
  const inviteNames = slideValues(template, project, project.slides[0]).names || template.name;

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-[#f4efe7] text-stone-900">
      {/* Top bar: where you are (left), the steps (centre), share and download (right) */}
      <header className="grid shrink-0 grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2 border-b border-stone-200 bg-white px-3 pt-[calc(0.5rem+env(safe-area-inset-top))] pb-2 md:h-16 md:grid-cols-[1fr_auto_1fr] md:px-4 md:py-0">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/"
            className="flex size-9 shrink-0 items-center justify-center rounded-full text-stone-600 ring-1 ring-stone-200 hover:bg-stone-100 hover:text-stone-900"
            aria-label="Back to templates"
            title="Back to templates"
          >
            <ArrowLeft className="size-4" />
          </Link>
          <div className="min-w-0">
            <p className="truncate font-display text-xl leading-tight text-stone-900">{template.name}</p>
            <p className="flex items-center gap-1.5 truncate text-[11px] text-stone-500" aria-live="polite">
              {isPdf ? "PDF" : isSite ? "Website" : "Video"} · {lang.nativeName}
              {!isPdf && ` · ${videoSeconds.toFixed(0)}s`}
              {savedAt && (
                <span className="inline-flex items-center gap-0.5 text-emerald-700">
                  · <Check className="size-3" aria-hidden /> Saved
                </span>
              )}
            </p>
          </div>
        </div>

        {/* The steps: always visible, so Basics and Music are never hidden behind Slides */}
        <nav aria-label="Steps" className="order-3 col-span-2 justify-self-center md:order-none md:col-span-1">
          <ol className="flex items-center gap-1 rounded-full bg-stone-100 p-1">
            {steps.map((st, i) => {
              const current = st.id === tab;
              return (
                <li key={st.id} className="flex items-center">
                  <button
                    type="button"
                    onClick={() => setTab(st.id)}
                    aria-current={current ? "step" : undefined}
                    title={st.hint}
                    className={`flex items-center gap-2 rounded-full py-1.5 pr-3.5 pl-1.5 text-sm font-medium transition-colors [&_svg]:size-4 ${
                      current ? "bg-white text-stone-900 shadow-sm ring-1 ring-stone-200" : "text-stone-600 hover:text-stone-900"
                    }`}
                  >
                    <span
                      className={`flex size-6 items-center justify-center rounded-full text-xs tabular-nums ${current ? "bg-[#7a1230] text-white" : "bg-white text-stone-600 ring-1 ring-stone-300"}`}
                    >
                      {i + 1}
                    </span>
                    <span className="hidden md:inline">{st.label}</span>
                    {st.id === "slides" && <span className="rounded-full bg-stone-200 px-1.5 text-[10px] tabular-nums">{project.slides.length}</span>}
                  </button>
                </li>
              );
            })}
            <li className="flex items-center">
              <button
                type="button"
                onClick={openExport}
                title="Preview the price and download"
                className="flex items-center gap-2 rounded-full py-1.5 pr-3.5 pl-1.5 text-sm font-medium text-stone-600 hover:text-stone-900"
              >
                <span className="flex size-6 items-center justify-center rounded-full bg-white text-xs text-stone-600 tabular-nums ring-1 ring-stone-300">{steps.length + 1}</span>
                <span className="hidden md:inline">Download</span>
              </button>
            </li>
          </ol>
        </nav>

        <div className="flex items-center justify-end gap-2">
          {!paid && (
            <span className="hidden rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium whitespace-nowrap text-amber-900 xl:inline">
              Free preview · <PriceTag templateId={template.id} item={format} /> to download
            </span>
          )}
          <Button variant="outline" onClick={() => setShareOpen(true)} aria-label="Share">
            <Share2 /> <span className="hidden sm:inline">Share</span>
          </Button>
          <span className="hidden md:contents">
            <AccountButton compact />
          </span>
          <Button
            onClick={openExport}
            aria-label={paid ? (isSite ? "Publish website" : `Download ${kindLabel}`) : isSite ? "Get the website invite" : "Get it without watermark"}
            className={paid ? "" : "bg-gradient-to-br from-[#9b2335] to-[#6b1020] text-amber-50 hover:brightness-110"}
          >
            {isPdf ? <FileText /> : isSite ? <Globe /> : <Film />}{" "}
            <span className="hidden sm:inline">{paid ? (isSite ? "Publish website" : `Download ${kindLabel}`) : isSite ? "Get the website invite" : "Get it without watermark"}</span>
          </Button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* Slides rail, only on the Slides tab */}
        {tab === "slides" && (
          <aside className="hidden w-72 shrink-0 flex-col border-r border-stone-200 bg-[#ede6db]/60 md:flex">
            {/* What's set for the whole invite, one click from changing it */}
            <div className="flex flex-col gap-1.5 border-b border-stone-200 p-3">
              <button
                type="button"
                onClick={() => setTab("setup")}
                className="group flex items-center gap-2.5 rounded-xl bg-white px-3 py-2 text-left ring-1 ring-stone-200 hover:ring-stone-300"
              >
                <Settings2 className="size-4 shrink-0 text-[#7a1230]" aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-stone-900">{inviteNames}</span>
                  <span className="block truncate text-[11px] text-stone-500">
                    {OCCASIONS[project.occasion].label} · {lang.name} · {fontSet.name.split(" (")[0]}
                  </span>
                </span>
                <Pencil className="size-3.5 text-stone-400 group-hover:text-stone-700" aria-label="Edit basics" />
              </button>
              {!isPdf && (
                <button
                  type="button"
                  onClick={() => setTab("music")}
                  className="group flex items-center gap-2.5 rounded-xl bg-white px-3 py-2 text-left ring-1 ring-stone-200 hover:ring-stone-300"
                >
                  <Music2 className="size-4 shrink-0 text-[#7a1230]" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-stone-900">{music ? music.title : "No music"}</span>
                    <span className="block truncate text-[11px] text-stone-500">{music ? "Music · change, trim or remove" : "Add a song to your video"}</span>
                  </span>
                  <Pencil className="size-3.5 text-stone-400 group-hover:text-stone-700" aria-label="Edit music" />
                </button>
              )}
            </div>
            <div className="flex-1 overflow-y-auto p-3">
              <SlideList template={template} project={deferredProject} activeId={activeId} onSelect={selectSlide} onMove={moveSlide} noun={noun} />
            </div>
            <div className="border-t border-stone-200 p-3">
              {!paid && eventCount >= 2 && (
                <button
                  onClick={() => setExportOpen(true)}
                  className="mb-3 w-full rounded-xl bg-white p-3 text-left text-xs text-stone-700 ring-1 ring-[#b8860b]/40 transition hover:ring-[#b8860b]"
                >
                  <span className="block font-medium text-stone-900">{eventCount} functions in one invite?</span>
                  The Event pack covers every function as a video and a website invite, with the map QR, for {inr(pricesFor(template.id).eventPack)}.
                </button>
              )}
              <AddSlideDialog template={template} project={deferredProject} disabled={project.slides.length >= 12} onAdd={addSlide} noun={noun} />
              <p className="mt-2 text-center text-[11px] text-stone-600">Drag ⋮⋮ or use the arrows to reorder · up to 12 {noun.toLowerCase()}s</p>
            </div>
          </aside>
        )}

        {/* Editing panel */}
        <main className="flex min-w-0 flex-1 flex-col">
          <div ref={formRef} className="flex-1 overflow-y-auto overscroll-contain">
            {/* Phones: the slides as a swipeable strip, like a native editor */}
            {tab === "slides" && (
              <div className="sticky top-0 z-10 border-b border-stone-200 bg-[#f4efe7]/95 backdrop-blur md:hidden">
                <ol className="flex snap-x gap-2 overflow-x-auto px-3 py-2.5" aria-label={`${noun}s`}>
                  {deferredProject.slides.map((sl, i) => (
                    <li key={sl.id} className="snap-start">
                      <button
                        type="button"
                        onClick={() => selectSlide(sl.id)}
                        aria-current={sl.id === activeId ? "true" : undefined}
                        aria-label={`${noun} ${i + 1}`}
                        className={`relative block w-14 overflow-hidden rounded-lg bg-black ring-2 transition ${sl.id === activeId ? "ring-[#7a1230]" : "ring-transparent opacity-80"}`}
                      >
                        <SlideThumb template={template} project={deferredProject} slide={sl} />
                        <span className="absolute bottom-0.5 left-1 text-[10px] font-semibold text-white drop-shadow">{i + 1}</span>
                      </button>
                    </li>
                  ))}
                  <li className="flex w-14 shrink-0 snap-start items-center justify-center">
                    <AddSlideDialog template={template} project={deferredProject} disabled={project.slides.length >= 12} onAdd={addSlide} noun={noun} compact />
                  </li>
                </ol>
              </div>
            )}
            <div className="mx-auto w-full max-w-xl px-4 py-5 md:px-6 md:py-6">
              {readyBanner && !paid && (
                <section aria-labelledby="ready-title" className="mb-6 flex flex-col gap-3 rounded-2xl bg-gradient-to-br from-[#7a1230] to-[#4f0b1f] p-5 text-amber-50 shadow-[0_20px_40px_-20px_rgba(107,16,32,0.7)]">
                  <div>
                    <h2 id="ready-title" className="font-display text-2xl text-white">
                      Your invite is ready
                    </h2>
                    <p className="text-sm text-amber-100/90">
                      Your names{project.slides.some((s) => s.values.date) ? " and date are" : " are"} in. Check the preview, then download it without the watermark for{" "}
                      <PriceTag templateId={template.id} item={format} />, GST included.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button onClick={openExport} className="h-11 bg-white px-5 text-stone-900 hover:bg-amber-50">
                      <Download /> Download now · <PriceTag templateId={template.id} item={format} />
                    </Button>
                    <Button variant="ghost" onClick={() => setReadyBanner(false)} className="h-11 text-amber-50 hover:bg-white/10 hover:text-white">
                      Personalise more first
                    </Button>
                  </div>
                </section>
              )}
              {tab === "setup" && <SetupPanel template={template} project={project} setProject={setProject} voice={voice} />}

              {tab === "slides" && activeSlide && (
                <div key={activeSlide.id} className="animate-in fade-in-0 duration-150">
                  <SlideForm
                    types={slideTypesOf(template)}
                    slide={activeSlide}
                    index={slideIndex}
                    count={project.slides.length}
                    language={project.language}
                    occasion={project.occasion}
                    voice={voice}
                    onChange={updateSlide}
                    noun={noun}
                    onDuplicate={() => setConfirmDuplicate(true)}
                    onMove={(to) => moveSlide(activeSlide.id, to)}
                    onDelete={() => {
                      const next = project.slides[slideIndex + 1] ?? project.slides[slideIndex - 1];
                      setProject((p) => ({ ...p, slides: p.slides.filter((s) => s.id !== activeSlide.id) }));
                      if (next) selectSlide(next.id);
                    }}
                  />
                  <div className="mt-6">
                    <SlidePhotos template={template} project={project} slide={activeSlide} onChange={updateSlide} />
                  </div>
                </div>
              )}

              {tab === "music" && (
                <div className="rounded-xl bg-white p-5 ring-1 ring-stone-200">
                  <MusicPanel
                    tracks={tracks}
                    music={music}
                    onChange={setMusic}
                    videoSeconds={videoSeconds}
                    suggestedEvent={project.slides.find((s) => s.type === "event")?.eventType}
                  />
                </div>
              )}
              {voice.error && <p className="mt-4 text-xs text-destructive">{voice.error}</p>}
            </div>
          </div>

          {/* Footer: back, where you are, and the next step */}
          <div className="flex items-center justify-between gap-2 border-t border-stone-200 bg-white px-3 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] md:gap-3 md:px-6 md:py-3">
            {tab === "slides" && slideIndex > 0 ? (
              <Button variant="outline" onClick={() => selectSlide(project.slides[slideIndex - 1].id)}>
                <ChevronLeft /> <span className="max-md:sr-only">Previous {noun.toLowerCase()}</span>
              </Button>
            ) : stepIndex > 0 ? (
              <Button variant="outline" onClick={() => setTab(steps[stepIndex - 1].id)}>
                <ChevronLeft /> {steps[stepIndex - 1].label}
              </Button>
            ) : (
              <span />
            )}

            {tab === "slides" ? (
              <div className="flex items-center gap-1" aria-label={`${noun} ${slideIndex + 1} of ${project.slides.length}`}>
                {project.slides.map((sl, i) => (
                  <button
                    key={sl.id}
                    type="button"
                    onClick={() => selectSlide(sl.id)}
                    aria-label={`${noun} ${i + 1}`}
                    className={`h-1.5 rounded-full transition-all ${i === slideIndex ? "w-6 bg-[#7a1230]" : "w-1.5 bg-stone-300 hover:bg-stone-400"}`}
                  />
                ))}
              </div>
            ) : (
              <span className="hidden text-xs text-stone-500 md:inline">
                Step {stepIndex + 1} of {steps.length + 1} · {steps[stepIndex]?.hint}
              </span>
            )}

            {tab === "slides" && slideIndex < project.slides.length - 1 ? (
              <Button variant="outline" onClick={() => selectSlide(project.slides[slideIndex + 1].id)}>
                <span className="max-md:hidden">Next {noun.toLowerCase()}</span>
                <span className="md:hidden">Next</span> <ChevronRight />
              </Button>
            ) : stepIndex < steps.length - 1 ? (
              <Button onClick={() => setTab(steps[stepIndex + 1].id)}>
                Next: {steps[stepIndex + 1].label} <ChevronRight />
              </Button>
            ) : (
              <Button onClick={openExport} className="bg-gradient-to-br from-[#9b2335] to-[#6b1020] text-amber-50 hover:brightness-110">
                <Download /> Next: Download
              </Button>
            )}
          </div>
        </main>

        {/* Preview: stays mounted across tabs so it never reloads */}
        <aside className="hidden w-[400px] shrink-0 flex-col items-center gap-3 overflow-y-auto border-l border-stone-200 bg-[#ede6db]/40 p-6 lg:flex">
          <div className="w-full max-w-[330px]">
            {isSite ? (
              // Website preview: the real page, fed from this draft as it autosaves
              <div className="overflow-hidden rounded-[28px] bg-white shadow-2xl ring-8 ring-stone-900">
                <iframe title="Website invite preview" src={`/site-preview/${template.id}?embed=1`} className="aspect-[9/17] w-full" />
              </div>
            ) : isPdf ? (
              // PDF preview: exactly the still that becomes this page
              <div className="relative overflow-hidden rounded-md bg-white shadow-2xl ring-1 ring-black/10">
                {!paid && <PreviewShield />}
                <SlideThumb template={template} project={deferredProject} slide={tab === "slides" ? activeSlide : deferredProject.slides[0]} watermark={!paid} mapQr={inputProps.mapQr} />
              </div>
            ) : (
              <div className="relative overflow-hidden rounded-[28px] bg-black shadow-2xl ring-8 ring-stone-900">
                <PreviewPlayer playerRef={playerRef} inputProps={inputProps} loop={loop} />
                {!paid && <PreviewShield />}
              </div>
            )}
          </div>
          {isPdf && (
            <p className="text-center text-xs text-stone-500 tabular-nums">
              Page {tab === "slides" ? slideIndex + 1 : 1} of {project.slides.length}
            </p>
          )}
          {isSite && (
            <a href={`/site-preview/${template.id}`} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-[#7a1230] underline underline-offset-4">
              Open the full preview
            </a>
          )}
          {!isPdf && !isSite && tab === "slides" && (
            <Tabs value={previewAll ? "all" : "slide"} onValueChange={(v) => setPreviewAll(v === "all")}>
              <TabsList>
                <TabsTrigger value="slide" className="px-3 text-xs">
                  This slide
                </TabsTrigger>
                <TabsTrigger value="all" className="px-3 text-xs">
                  Whole video
                </TabsTrigger>
              </TabsList>
            </Tabs>
          )}
          {!isPdf && <p className="text-center text-[11px] text-stone-500">Unmute the player to hear the music</p>}
        </aside>
      </div>

      {/* Phones and tablets: a floating Preview button and a full-height preview sheet */}
      <button
        type="button"
        onClick={() => setPreviewOpen(true)}
        className="fixed right-4 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 inline-flex h-12 items-center gap-2 rounded-full bg-stone-900 px-5 text-sm font-medium text-white shadow-[0_12px_30px_-10px_rgba(0,0,0,0.6)] active:scale-95 lg:hidden"
      >
        <Eye className="size-4" aria-hidden /> Preview
      </button>
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="bg-[#1c1917] text-white ring-0 sm:max-w-md lg:hidden">
          <DialogHeader>
            <DialogTitle className="text-white">Preview</DialogTitle>
            <DialogDescription className="text-stone-400">{paid ? "Your design, as it will download." : "With a watermark until you download it."}</DialogDescription>
          </DialogHeader>
          <div className="mx-auto w-full max-w-[min(340px,calc((92dvh-11rem)*0.5625))]">
            {previewOpen &&
              (isSite ? (
                <div className="overflow-hidden rounded-[28px] bg-white ring-4 ring-stone-700">
                  <iframe title="Website invite preview" src={`/site-preview/${template.id}?embed=1`} className="aspect-[9/17] w-full" />
                </div>
              ) : isPdf ? (
                <div className="overflow-hidden rounded-md bg-white">
                  <SlideThumb template={template} project={deferredProject} slide={tab === "slides" ? activeSlide : deferredProject.slides[0]} watermark={!paid} mapQr={inputProps.mapQr} />
                </div>
              ) : (
                <div className="relative overflow-hidden rounded-[24px] bg-black ring-4 ring-stone-700">
                  <PreviewPlayer playerRef={mobilePlayerRef} inputProps={inputProps} loop={loop} />
                  {!paid && <PreviewShield />}
                </div>
              ))}
          </div>
          {!isPdf && !isSite && tab === "slides" && (
            <div className="flex justify-center">
              <Tabs value={previewAll ? "all" : "slide"} onValueChange={(v) => setPreviewAll(v === "all")}>
                <TabsList>
                  <TabsTrigger value="slide" className="px-3 text-xs">
                    This slide
                  </TabsTrigger>
                  <TabsTrigger value="all" className="px-3 text-xs">
                    Whole video
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
          )}
          <Button onClick={() => (setPreviewOpen(false), openExport())} className="h-11 bg-gradient-to-br from-[#9b2335] to-[#6b1020] text-amber-50">
            {paid ? (isSite ? "Publish website" : `Download ${kindLabel}`) : isSite ? "Get the website invite" : "Get it without watermark"}
          </Button>
        </DialogContent>
      </Dialog>

      <WhatsAppHelp context={`editor: ${template.name}`} />
      <ShareDialog
        open={shareOpen}
        onOpenChange={setShareOpen}
        templateId={template.id}
        format={format}
        project={project}
        music={musicSettings}
        draftId={serverDraftId}
        onDraftId={(id) => {
          setServerDraftId(id);
          try {
            localStorage.setItem(`${draftKey}:id`, id);
          } catch {
            // ignore
          }
        }}
      />
      {nudgeShown && !shareOpen && (
        <div role="status" className="fixed bottom-4 left-4 z-40 flex max-w-sm items-start gap-3 rounded-2xl bg-white p-4 shadow-2xl ring-1 ring-stone-900/10 sm:bottom-6 sm:left-6">
          <div className="flex-1">
            <p className="text-sm font-medium">Keep your progress</p>
            <p className="text-xs text-stone-600">Get a link to this invite, to come back later or show the family.</p>
            <Button
              size="sm"
              className="mt-2"
              onClick={() => {
                setNudgeShown(false);
                setShareOpen(true);
              }}
            >
              Get my link
            </Button>
          </div>
          <button onClick={() => setNudgeShown(false)} aria-label="Dismiss" className="rounded p-1 text-stone-400 hover:text-stone-700">
            <X className="size-4" />
          </button>
        </div>
      )}
      <Dialog open={confirmDuplicate} onOpenChange={setConfirmDuplicate}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Duplicate this {noun.toLowerCase()}?</DialogTitle>
            <DialogDescription>
              A copy of {noun.toLowerCase()} {slideIndex + 1} ({activeSlide?.type === "event" ? lang.events[activeSlide.eventType] : activeSlide ? SLIDE_LABEL[activeSlide.type] : ""}), with
              everything you typed, goes right after it. You can then change the copy without touching the original.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirmDuplicate(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                duplicateSlide();
                setConfirmDuplicate(false);
              }}
            >
              <Copy /> Duplicate
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={exportOpen} onOpenChange={setExportOpen}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{isSite ? (paid ? "Publish your website invite" : "Get your website invite") : paid ? `Download your ${kindLabel}` : `Get your ${kindLabel} without the watermark`}</DialogTitle>
            <DialogDescription>
              {isPdf
                ? `${project.slides.length} pages in ${lang.name}.`
                : `${project.slides.length} slides, ${videoSeconds.toFixed(1)} seconds, in ${lang.name}${music ? `, with "${music.title}"` : ", no music"}.`}
            </DialogDescription>
          </DialogHeader>
          <ExportPanel key={String(paid)} templateId={template.id} template={template} formats={template.formats} project={project} music={musicSettings} format={isSite ? "website" : isPdf ? "pdf" : "mp4"} orderState={orderState} draftId={serverDraftId} />
        </DialogContent>
      </Dialog>
    </div>
  );
}
