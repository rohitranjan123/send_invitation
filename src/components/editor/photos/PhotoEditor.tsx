"use client";

import { useRef, useState } from "react";
import { FlipHorizontal2, RotateCcw, RotateCw, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { addToLibrary, imageAspect } from "@/lib/photo/library";
import { PhotoBox } from "@/remotion/PhotoBox";
import type { PhotoItem } from "@/remotion/photos";
import { BackgroundTool } from "./BackgroundTool";

const RATIOS: { label: string; value: number | null }[] = [
  { label: "Original", value: null },
  { label: "1:1", value: 1 },
  { label: "4:5", value: 4 / 5 },
  { label: "3:4", value: 3 / 4 },
  { label: "2:3", value: 2 / 3 },
  { label: "9:16", value: 9 / 16 },
  { label: "3:2", value: 3 / 2 },
  { label: "16:9", value: 16 / 9 },
];
const SHAPES: { label: string; value: PhotoItem["shape"] }[] = [
  { label: "Square corners", value: "rect" },
  { label: "Rounded", value: "rounded" },
  { label: "Circle", value: "circle" },
  { label: "Arch", value: "arch" },
];
const SWATCHES = ["#FFFFFF", "#FBEFD5", "#E9C46A", "#C9A227", "#7A1230", "#1B2A4A", "#2F6B3A", "#000000"];
const PREVIEW = 320;

function Range({ label, value, min, max, step = 1, format, onChange }: { label: string; value: number; min: number; max: number; step?: number; format?: (v: number) => string; onChange: (v: number) => void }) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="flex justify-between text-stone-900">
        {label}
        <span className="text-stone-500 tabular-nums">{format ? format(value) : value}</span>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="accent-[#7a1230]" />
    </label>
  );
}

function Swatches({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={label}>
      {SWATCHES.map((c) => (
        <button
          key={c}
          type="button"
          onClick={() => onChange(c)}
          aria-label={c}
          aria-pressed={value.toUpperCase() === c}
          className={`size-7 rounded-full ring-1 ring-stone-300 ${value.toUpperCase() === c ? "outline-2 outline-offset-2 outline-[#7a1230]" : ""}`}
          style={{ background: c }}
        />
      ))}
      <input type="color" value={value} onChange={(e) => onChange(e.target.value.toUpperCase())} aria-label={`Custom ${label.toLowerCase()}`} className="h-7 w-9 cursor-pointer rounded border border-stone-300" />
    </div>
  );
}

const chip = (active: boolean) => `rounded-lg px-3 py-1.5 text-sm ring-1 ${active ? "bg-stone-900 text-white ring-stone-900" : "bg-white ring-stone-300 hover:bg-stone-50"}`;

/** Edit one photo or sticker: crop and ratio, frame, adjustments, motion and background. Changes preview live. */
export function PhotoEditor({ item, open, onOpenChange, onChange }: { item: PhotoItem; open: boolean; onOpenChange: (o: boolean) => void; onChange: (i: PhotoItem) => void }) {
  const [tab, setTab] = useState<"crop" | "frame" | "adjust" | "motion" | "background">("crop");
  const [start] = useState(item);
  const set = (patch: Partial<PhotoItem>) => onChange({ ...item, ...patch });
  const drag = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const isPhoto = item.kind === "photo";
  const unit = PREVIEW / ((item.width / 100) * 1080);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[94vh] overflow-y-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>Edit {isPhoto ? "photo" : "sticker"}</DialogTitle>
          <DialogDescription>Changes show on the slide straight away. Use “Arrange on slide” to move and resize it.</DialogDescription>
        </DialogHeader>

        <div className="grid gap-6 md:grid-cols-[360px_1fr]">
          {/* Live preview; drag to reposition the photo inside its frame */}
          <div className="flex flex-col items-center gap-2">
            <div
              className="flex min-h-[380px] w-full items-center justify-center rounded-2xl bg-[repeating-conic-gradient(#e7e5e4_0%_25%,#fafaf9_0%_50%)] bg-[length:18px_18px] p-5 ring-1 ring-stone-200"
              onPointerDown={(e) => {
                if (item.zoom <= 1 && item.aspect === null) return;
                drag.current = { x: e.clientX, y: e.clientY, panX: item.panX, panY: item.panY };
                (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                const d = drag.current;
                if (!d) return;
                const k = 100 / PREVIEW;
                set({ panX: Math.max(-50, Math.min(50, d.panX - (e.clientX - d.x) * k)), panY: Math.max(-50, Math.min(50, d.panY - (e.clientY - d.y) * k)) });
              }}
              onPointerUp={() => (drag.current = null)}
              style={{ cursor: item.zoom > 1 || item.aspect !== null ? "grab" : "default" }}
            >
              <div style={{ width: PREVIEW, transform: `rotate(${item.rotation}deg)` }}>
                <PhotoBox item={item} unit={unit} outsideVideo />
              </div>
            </div>
            {(item.zoom > 1 || item.aspect !== null) && <p className="text-xs text-stone-500">Drag the photo to choose what shows in the frame.</p>}
          </div>

          <div className="flex min-w-0 flex-col gap-4">
            <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
              <TabsList className="flex-wrap">
                <TabsTrigger value="crop">Crop</TabsTrigger>
                <TabsTrigger value="frame">Frame</TabsTrigger>
                <TabsTrigger value="adjust">Adjust</TabsTrigger>
                <TabsTrigger value="motion">Motion</TabsTrigger>
                {isPhoto && <TabsTrigger value="background">Background</TabsTrigger>}
              </TabsList>
            </Tabs>

            {tab === "crop" && (
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <p className="text-sm font-medium">Ratio</p>
                  <div className="flex flex-wrap gap-1.5">
                    {RATIOS.map((r) => (
                      <button key={r.label} type="button" className={chip(item.aspect === r.value)} onClick={() => set({ aspect: r.value, shape: r.value !== 1 && item.shape === "circle" ? "rounded" : item.shape })}>
                        {r.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <p className="text-sm font-medium">Shape</p>
                  <div className="flex flex-wrap gap-1.5">
                    {SHAPES.map((sh) => (
                      <button key={sh.value} type="button" className={chip(item.shape === sh.value)} onClick={() => set({ shape: sh.value, aspect: sh.value === "circle" ? 1 : sh.value === "arch" && item.aspect === null ? 3 / 4 : item.aspect })}>
                        {sh.label}
                      </button>
                    ))}
                  </div>
                </div>
                <Range label="Zoom" value={item.zoom} min={1} max={4} step={0.01} format={(v) => `${Math.round(v * 100)}%`} onChange={(v) => set({ zoom: v })} />
                <div className="grid grid-cols-2 gap-4">
                  <Range label="Left / right" value={item.panX} min={-50} max={50} onChange={(v) => set({ panX: v })} />
                  <Range label="Up / down" value={item.panY} min={-50} max={50} onChange={(v) => set({ panY: v })} />
                </div>
              </div>
            )}

            {tab === "frame" && (
              <div className="flex flex-col gap-4">
                <Range label="Border" value={item.border.width} min={0} max={40} format={(v) => (v ? `${v}px` : "None")} onChange={(v) => set({ border: { ...item.border, width: v } })} />
                {item.border.width > 0 && <Swatches label="Border colour" value={item.border.color} onChange={(c) => set({ border: { ...item.border, color: c } })} />}
                {item.shape === "rounded" && <Range label="Corner radius" value={item.radius} min={0} max={50} format={(v) => `${v}%`} onChange={(v) => set({ radius: v })} />}
                <Range label="Outline" value={item.outline.width} min={0} max={20} format={(v) => (v ? `${v}px` : "None")} onChange={(v) => set({ outline: { ...item.outline, width: v } })} />
                {item.outline.width > 0 && <Swatches label="Outline colour" value={item.outline.color} onChange={(c) => set({ outline: { ...item.outline, color: c } })} />}
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={item.shadow} onChange={(e) => set({ shadow: e.target.checked })} className="accent-[#7a1230]" /> Soft shadow
                </label>
                <Range label="Opacity" value={item.opacity} min={0.1} max={1} step={0.01} format={(v) => `${Math.round(v * 100)}%`} onChange={(v) => set({ opacity: v })} />
              </div>
            )}

            {tab === "adjust" && (
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-end gap-2">
                  <div className="min-w-48 flex-1">
                    <Range label="Rotation" value={item.rotation} min={-180} max={180} format={(v) => `${v}°`} onChange={(v) => set({ rotation: v })} />
                  </div>
                  <Button size="sm" variant="outline" aria-label="Rotate left" onClick={() => set({ rotation: ((item.rotation - 90 + 540) % 360) - 180 })}>
                    <RotateCcw />
                  </Button>
                  <Button size="sm" variant="outline" aria-label="Rotate right" onClick={() => set({ rotation: ((item.rotation + 90 + 540) % 360) - 180 })}>
                    <RotateCw />
                  </Button>
                  <Button size="sm" variant={item.flipX ? "default" : "outline"} aria-label="Flip" aria-pressed={item.flipX} onClick={() => set({ flipX: !item.flipX })}>
                    <FlipHorizontal2 />
                  </Button>
                </div>
                <Range label="Brightness" value={item.brightness} min={0.3} max={1.8} step={0.01} format={(v) => `${Math.round(v * 100)}%`} onChange={(v) => set({ brightness: v })} />
                <Range label="Contrast" value={item.contrast} min={0.3} max={1.8} step={0.01} format={(v) => `${Math.round(v * 100)}%`} onChange={(v) => set({ contrast: v })} />
                <Range label="Saturation" value={item.saturation} min={0} max={2} step={0.01} format={(v) => `${Math.round(v * 100)}%`} onChange={(v) => set({ saturation: v })} />
              </div>
            )}

            {tab === "motion" && (
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <p className="text-sm font-medium">Entrance</p>
                  <div className="flex flex-wrap gap-1.5">
                    {(["none", "fade", "pop", "rise"] as const).map((v) => (
                      <button key={v} type="button" className={chip(item.entrance === v)} onClick={() => set({ entrance: v })}>
                        {{ none: "None", fade: "Fade in", pop: "Pop", rise: "Rise up" }[v]}
                      </button>
                    ))}
                  </div>
                </div>
                <Range label="Appears after" value={item.delay} min={0} max={150} step={5} format={(v) => `${(v / 30).toFixed(1)}s`} onChange={(v) => set({ delay: v })} />
                <div className="flex flex-col gap-2">
                  <p className="text-sm font-medium">While on screen</p>
                  <div className="flex flex-wrap gap-1.5">
                    {(["none", "float", "sway", "pulse"] as const).map((v) => (
                      <button key={v} type="button" className={chip(item.loop === v)} onClick={() => set({ loop: v })}>
                        {{ none: "Still", float: "Float", sway: "Sway", pulse: "Pulse" }[v]}
                      </button>
                    ))}
                  </div>
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={item.front} onChange={(e) => set({ front: e.target.checked })} className="accent-[#7a1230]" /> Show in front of the slide&apos;s text
                </label>
              </div>
            )}

            {tab === "background" && isPhoto && (
              <div className="flex flex-col gap-3">
                <BackgroundTool
                  original={item.original ?? item.src}
                  current={item.src}
                  onApply={(r) => {
                    // A cut-out looks best unframed, with a soft shadow.
                    onChange({ ...item, original: item.original ?? item.src, src: r.src, srcAspect: r.aspect, aspect: null, shape: "rect", border: { ...item.border, width: 0 }, zoom: 1, panX: 0, panY: 0, shadow: true });
                    addToLibrary({ src: r.src, original: item.original ?? item.src, aspect: r.aspect, cutout: true });
                  }}
                />
                {item.original && item.original !== item.src && (
                  <Button size="sm" variant="outline" className="self-start" onClick={async () => set({ src: item.original!, srcAspect: await imageAspect(item.original!) })}>
                    Use the original photo again
                  </Button>
                )}
              </div>
            )}

            <div className="mt-auto flex justify-between gap-2 border-t border-stone-100 pt-4">
              <Button variant="ghost" onClick={() => onChange(start)}>
                <Undo2 /> Undo all changes
              </Button>
              <Button onClick={() => onOpenChange(false)}>Done</Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
