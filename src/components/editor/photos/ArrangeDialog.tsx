"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Eye, EyeOff, Layers, RotateCw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PhotoBox } from "@/remotion/PhotoBox";
import type { PhotoItem } from "@/remotion/photos";
import type { Template } from "@/remotion/schema";
import type { Project, Slide } from "@/remotion/slides";

const SlideThumb = dynamic(() => import("../SlideThumb"), { ssr: false, loading: () => <div className="h-full w-full animate-pulse bg-stone-300" /> });

type Drag =
  | { kind: "move"; id: string; x: number; y: number; ox: number; oy: number }
  | { kind: "resize"; id: string; cx: number; cy: number; d0: number; w0: number }
  | { kind: "rotate"; id: string; cx: number; cy: number };

const url = (s: string) => (s.startsWith("/") || s.startsWith("http") ? s : `/${s}`);

/**
 * Place photos and stickers on the slide: drag to move, the corner to
 * resize, the round handle to rotate. The layer list sets what's on top.
 */
export function ArrangeDialog({
  open,
  onOpenChange,
  template,
  project,
  slide,
  onChange,
  selectedId,
  onSelect,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  template: Template;
  project: Project;
  slide: Slide;
  onChange: (photos: PhotoItem[]) => void;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [stageW, setStageW] = useState(360);
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const photos = slide.photos;
  const bare = useMemo(() => ({ ...slide, photos: [] }), [slide]);
  const byZ = [...photos].sort((a, b) => b.z - a.z);

  useEffect(() => {
    if (!open) return;
    const el = stage.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setStageW(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, [open]);

  const update = (id: string, patch: Partial<PhotoItem>) => onChange(photos.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  const pct = (e: { clientX: number; clientY: number }) => {
    const r = stage.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100, r };
  };

  // Reorder layers: swap z with the neighbour above/below.
  const shift = (id: string, dir: 1 | -1) => {
    const sorted = [...photos].sort((a, b) => a.z - b.z);
    const i = sorted.findIndex((p) => p.id === id);
    const j = i + dir;
    if (j < 0 || j >= sorted.length) return;
    const zs = sorted.map((_, k) => k);
    [zs[i], zs[j]] = [zs[j], zs[i]];
    onChange(photos.map((p) => ({ ...p, z: zs[sorted.findIndex((s) => s.id === p.id)] })));
  };

  const onMove = (e: React.PointerEvent) => {
    if (!drag) return;
    const { x, y, r } = pct(e);
    if (drag.kind === "move") {
      let nx = drag.ox + (x - drag.x);
      let ny = drag.oy + (y - drag.y);
      if (Math.abs(nx - 50) < 1.5) nx = 50; // snap to the centre lines
      if (Math.abs(ny - 50) < 1.2) ny = 50;
      update(drag.id, { x: Math.round(nx * 10) / 10, y: Math.round(ny * 10) / 10 });
    } else if (drag.kind === "resize") {
      const d = Math.hypot(e.clientX - drag.cx, e.clientY - drag.cy);
      update(drag.id, { width: Math.max(4, Math.min(160, Math.round(drag.w0 * (d / drag.d0) * 10) / 10)) });
    } else {
      const a = (Math.atan2(e.clientY - drag.cy, e.clientX - drag.cx) * 180) / Math.PI + 90;
      let deg = Math.round(((a + 540) % 360) - 180);
      for (const s of [-180, -90, 0, 90, 180]) if (Math.abs(deg - s) < 4) deg = s;
      update(drag.id, { rotation: deg });
    }
    void r;
  };

  const center = (id: string) => {
    const el = stage.current!.querySelector<HTMLElement>(`[data-photo="${id}"]`)!;
    const b = el.getBoundingClientRect();
    return { cx: b.left + b.width / 2, cy: b.top + b.height / 2 };
  };

  const sel = photos.find((p) => p.id === selectedId) ?? null;
  const unit = stageW / 1080;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[96vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Arrange on slide</DialogTitle>
          <DialogDescription>Drag to move. Pull the corner to resize, the round handle to rotate. Arrow keys nudge the selected item.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-5 md:grid-cols-[minmax(0,360px)_1fr]">
          <div
            ref={stage}
            className="relative mx-auto aspect-[9/16] w-full max-w-[360px] touch-none overflow-hidden rounded-xl bg-stone-800 shadow-lg ring-1 ring-black/10 select-none"
            onPointerMove={onMove}
            onPointerUp={() => setDrag(null)}
            onPointerDown={(e) => {
              if (e.target === e.currentTarget) onSelect(null);
            }}
            tabIndex={0}
            onKeyDown={(e) => {
              if (!sel) return;
              const step = e.shiftKey ? 2 : 0.4;
              const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
              if (d) {
                e.preventDefault();
                update(sel.id, { x: sel.x + d[0], y: sel.y + d[1] });
              }
            }}
          >
            <div className="pointer-events-none absolute inset-0">
              <SlideThumb template={template} project={project} slide={bare} />
            </div>
            {drag?.kind === "move" && (
              <>
                {sel?.x === 50 && <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-sky-400" />}
                {sel?.y === 50 && <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-sky-400" />}
              </>
            )}
            {[...photos]
              .sort((a, b) => a.z - b.z)
              .map((p) => (
                <div
                  key={p.id}
                  data-photo={p.id}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    onSelect(p.id);
                    const { x, y } = pct(e);
                    setDrag({ kind: "move", id: p.id, x, y, ox: p.x, oy: p.y });
                    stage.current!.setPointerCapture(e.pointerId);
                  }}
                  className="absolute cursor-move"
                  style={{
                    left: `${p.x}%`,
                    top: `${p.y}%`,
                    width: `${p.width}%`,
                    transform: `translate(-50%, -50%) rotate(${p.rotation}deg)`,
                    zIndex: (p.front ? 100 : 0) + p.z,
                    visibility: hidden.has(p.id) ? "hidden" : "visible",
                    outline: p.id === selectedId ? "2px solid #38bdf8" : undefined,
                    outlineOffset: 2,
                  }}
                >
                  <PhotoBox item={p} unit={unit} outsideVideo />
                  {p.id === selectedId && (
                    <>
                      <span
                        role="button"
                        aria-label="Resize"
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          const { cx, cy } = center(p.id);
                          setDrag({ kind: "resize", id: p.id, cx, cy, d0: Math.max(10, Math.hypot(e.clientX - cx, e.clientY - cy)), w0: p.width });
                          stage.current!.setPointerCapture(e.pointerId);
                        }}
                        className="absolute -right-2 -bottom-2 size-4 cursor-nwse-resize rounded-sm border-2 border-white bg-sky-500 shadow"
                      />
                      <span
                        role="button"
                        aria-label="Rotate"
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          const { cx, cy } = center(p.id);
                          setDrag({ kind: "rotate", id: p.id, cx, cy });
                          stage.current!.setPointerCapture(e.pointerId);
                        }}
                        className="absolute -top-7 left-1/2 flex size-5 -translate-x-1/2 cursor-grab items-center justify-center rounded-full border-2 border-white bg-sky-500 text-white shadow"
                      >
                        <RotateCw className="size-3" />
                      </span>
                    </>
                  )}
                </div>
              ))}
          </div>

          <div className="flex flex-col gap-3">
            <h3 className="flex items-center gap-2 text-sm font-medium">
              <Layers className="size-4" aria-hidden /> Layers <span className="font-normal text-stone-500">top first</span>
            </h3>
            {byZ.length === 0 ? (
              <p className="text-sm text-stone-600">No photos or stickers on this slide yet.</p>
            ) : (
              <ul className="flex flex-col gap-1.5">
                {byZ.map((p, i) => (
                  <li
                    key={p.id}
                    className={`flex items-center gap-2 rounded-xl p-1.5 ring-1 ${p.id === selectedId ? "bg-sky-50 ring-sky-300" : "bg-white ring-stone-200"}`}
                  >
                    <button type="button" onClick={() => onSelect(p.id)} className="flex min-w-0 flex-1 items-center gap-2 text-left">
                      {/* eslint-disable-next-line @next/next/no-img-element -- thumbnail */}
                      <img src={url(p.src)} alt="" className="size-10 rounded-md bg-stone-100 object-contain" />
                      <span className="min-w-0">
                        <span className="block truncate text-sm">{p.kind === "sticker" ? "Sticker" : "Photo"}</span>
                        <span className="block text-[11px] text-stone-500">{p.front ? "In front of text" : "Behind text"}</span>
                      </span>
                    </button>
                    <button type="button" onClick={() => shift(p.id, 1)} disabled={i === 0} aria-label="Bring forward" className="rounded p-1 text-stone-600 hover:bg-stone-100 disabled:opacity-30">
                      <ArrowUp className="size-4" />
                    </button>
                    <button type="button" onClick={() => shift(p.id, -1)} disabled={i === byZ.length - 1} aria-label="Send backward" className="rounded p-1 text-stone-600 hover:bg-stone-100 disabled:opacity-30">
                      <ArrowDown className="size-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setHidden((h) => (h.has(p.id) ? new Set([...h].filter((x) => x !== p.id)) : new Set([...h, p.id])))}
                      aria-label={hidden.has(p.id) ? "Show while arranging" : "Hide while arranging"}
                      className="rounded p-1 text-stone-600 hover:bg-stone-100"
                    >
                      {hidden.has(p.id) ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                    <button type="button" onClick={() => onChange(photos.filter((x) => x.id !== p.id))} aria-label="Remove" className="rounded p-1 text-stone-600 hover:bg-red-50 hover:text-red-700">
                      <Trash2 className="size-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {sel && (
              <div className="flex flex-col gap-2 rounded-xl bg-stone-50 p-3 text-sm ring-1 ring-stone-200">
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={sel.front} onChange={(e) => update(sel.id, { front: e.target.checked })} className="accent-[#7a1230]" /> In front of the slide&apos;s text
                </label>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => update(sel.id, { x: 50 })}>
                    Centre across
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => update(sel.id, { y: 50 })}>
                    Centre down
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => update(sel.id, { rotation: 0 })}>
                    Straighten
                  </Button>
                </div>
              </div>
            )}
            <Button className="mt-auto self-end" onClick={() => onOpenChange(false)}>
              Done
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
