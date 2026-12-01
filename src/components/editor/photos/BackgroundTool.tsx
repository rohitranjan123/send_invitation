"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Eraser, Loader2, MousePointerClick, Paintbrush, RotateCcw, Undo2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { uploadPhoto } from "@/lib/photo/library";
import { objectMask, peopleMask } from "@/lib/photo/segment";

type Mode = "erase" | "restore" | "tap";
const MAX = 1600;

const srcUrl = (s: string) => (s.startsWith("/") || s.startsWith("http") ? s : `/${s}`);

/**
 * Remove a photo's background: automatically for people, by tapping any
 * object, and by hand with erase and restore brushes. Works on the original
 * upload, so a cut can always be redone.
 */
export function BackgroundTool({ original, current, onApply }: { original: string; current: string; onApply: (r: { src: string; aspect: number }) => void }) {
  const view = useRef<HTMLCanvasElement>(null);
  const work = useRef<HTMLCanvasElement | null>(null); // original pixels
  const mask = useRef<Float32Array | null>(null);
  const history = useRef<Float32Array[]>([]);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [mode, setMode] = useState<Mode>("erase");
  const [brush, setBrush] = useState(40);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [canUndo, setCanUndo] = useState(false);
  const painting = useRef(false);

  const draw = useCallback(() => {
    const c = view.current;
    const src = work.current;
    const m = mask.current;
    if (!c || !src || !m) return;
    const ctx = c.getContext("2d")!;
    const img = src.getContext("2d")!.getImageData(0, 0, src.width, src.height);
    for (let i = 0; i < m.length; i++) img.data[i * 4 + 3] = Math.round(img.data[i * 4 + 3] * m[i]);
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.putImageData(img, 0, 0);
  }, []);

  // Load the original, and start from the current cut-out's alpha if there is one.
  useEffect(() => {
    let live = true;
    (async () => {
      const load = (s: string) =>
        new Promise<HTMLImageElement>((res, rej) => {
          const i = new Image();
          i.onload = () => res(i);
          i.onerror = rej;
          i.src = srcUrl(s);
        });
      const img = await load(original);
      if (!live) return;
      const scale = Math.min(1, MAX / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.round(img.naturalWidth * scale);
      const h = Math.round(img.naturalHeight * scale);
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      c.getContext("2d", { willReadFrequently: true })!.drawImage(img, 0, 0, w, h);
      work.current = c;
      const m = new Float32Array(w * h).fill(1);
      if (current !== original) {
        // Existing cut-out: reuse its transparency (it may be cropped, so only if same shape)
        const cur = await load(current).catch(() => null);
        if (cur && Math.abs(cur.naturalWidth / cur.naturalHeight - w / h) < 0.01) {
          const t = document.createElement("canvas");
          t.width = w;
          t.height = h;
          const tc = t.getContext("2d", { willReadFrequently: true })!;
          tc.drawImage(cur, 0, 0, w, h);
          const a = tc.getImageData(0, 0, w, h).data;
          for (let i = 0; i < m.length; i++) m[i] = a[i * 4 + 3] / 255;
        }
      }
      mask.current = m;
      setSize({ w, h });
    })().catch(() => setError("Couldn't load this photo"));
    return () => {
      live = false;
    };
  }, [original, current]);

  useEffect(() => {
    if (size) draw();
  }, [size, draw]);

  const remember = () => {
    if (mask.current) history.current = [...history.current.slice(-14), mask.current.slice()];
    setCanUndo(true);
  };

  async function run(label: string, fn: () => Promise<Float32Array>) {
    setBusy(label);
    setError(null);
    try {
      remember();
      mask.current = await fn();
      setDirty(true);
      draw();
    } catch {
      setError("That didn't work on this photo. Try the other option or the brushes.");
    } finally {
      setBusy(null);
    }
  }

  const point = (e: React.PointerEvent) => {
    const c = view.current!;
    const r = c.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * c.width, y: ((e.clientY - r.top) / r.height) * c.height, fx: (e.clientX - r.left) / r.width, fy: (e.clientY - r.top) / r.height };
  };

  const paint = (e: React.PointerEvent) => {
    const m = mask.current;
    const c = view.current;
    if (!m || !c || !size) return;
    const { x, y } = point(e);
    const rPx = (brush / 100) * Math.max(size.w, size.h) * 0.25;
    const target = mode === "erase" ? 0 : 1;
    const x0 = Math.max(0, Math.floor(x - rPx));
    const x1 = Math.min(size.w - 1, Math.ceil(x + rPx));
    const y0 = Math.max(0, Math.floor(y - rPx));
    const y1 = Math.min(size.h - 1, Math.ceil(y + rPx));
    for (let yy = y0; yy <= y1; yy++)
      for (let xx = x0; xx <= x1; xx++) {
        const d = Math.hypot(xx - x, yy - y) / rPx;
        if (d > 1) continue;
        const k = d < 0.7 ? 1 : (1 - d) / 0.3; // soft edge
        const i = yy * size.w + xx;
        m[i] = m[i] + (target - m[i]) * k;
      }
    setDirty(true);
    draw();
  };

  async function apply() {
    const c = view.current;
    const m = mask.current;
    if (!c || !m || !size) return;
    setBusy("Saving");
    try {
      // Crop to what's left, with a little room.
      let minX = size.w, minY = size.h, maxX = 0, maxY = 0;
      for (let i = 0; i < m.length; i++)
        if (m[i] > 0.05) {
          const x = i % size.w;
          const y = (i / size.w) | 0;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      if (maxX <= minX) throw new Error("Nothing left to keep");
      const pad = Math.round(Math.max(size.w, size.h) * 0.02);
      minX = Math.max(0, minX - pad);
      minY = Math.max(0, minY - pad);
      maxX = Math.min(size.w - 1, maxX + pad);
      maxY = Math.min(size.h - 1, maxY + pad);
      const out = document.createElement("canvas");
      out.width = maxX - minX + 1;
      out.height = maxY - minY + 1;
      out.getContext("2d")!.drawImage(c, minX, minY, out.width, out.height, 0, 0, out.width, out.height);
      const blob = await new Promise<Blob | null>((r) => out.toBlob(r, "image/png"));
      if (!blob) throw new Error("Couldn't save");
      onApply(await uploadPhoto(blob, true));
      setDirty(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save");
    } finally {
      setBusy(null);
    }
  }

  const tool = (m: Mode, icon: React.ReactNode, label: string) => (
    <button
      type="button"
      onClick={() => setMode(m)}
      aria-pressed={mode === m}
      className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm ring-1 ${mode === m ? "bg-stone-900 text-white ring-stone-900" : "bg-white ring-stone-300 hover:bg-stone-50"}`}
    >
      {icon} {label}
    </button>
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" disabled={!size || !!busy} onClick={() => run("Finding people", () => peopleMask(work.current!))}>
          {busy === "Finding people" ? <Loader2 className="animate-spin" /> : <Users />} Auto: keep people
        </Button>
        {tool("tap", <MousePointerClick className="size-4" />, "Tap to keep an object")}
        {tool("erase", <Eraser className="size-4" />, "Erase")}
        {tool("restore", <Paintbrush className="size-4" />, "Restore")}
      </div>
      {(mode === "erase" || mode === "restore") && (
        <label className="flex items-center gap-3 text-sm">
          Brush size
          <input type="range" min={4} max={100} value={brush} onChange={(e) => setBrush(Number(e.target.value))} className="flex-1 accent-[#7a1230]" />
        </label>
      )}
      <div className="relative flex max-h-[52vh] min-h-48 items-center justify-center overflow-hidden rounded-xl bg-[repeating-conic-gradient(#e7e5e4_0%_25%,#fff_0%_50%)] bg-[length:18px_18px] ring-1 ring-stone-200">
        {!size && !error && <Loader2 className="size-6 animate-spin text-stone-400" />}
        {size && (
          <canvas
            ref={view}
            width={size.w}
            height={size.h}
            className={`max-h-[52vh] max-w-full touch-none ${mode === "tap" ? "cursor-crosshair" : "cursor-cell"}`}
            onPointerDown={(e) => {
              if (busy) return;
              if (mode === "tap") {
                const { fx, fy } = point(e);
                run("Selecting", () => objectMask(work.current!, fx, fy));
                return;
              }
              remember();
              painting.current = true;
              (e.target as HTMLCanvasElement).setPointerCapture(e.pointerId);
              paint(e);
            }}
            onPointerMove={(e) => painting.current && paint(e)}
            onPointerUp={() => (painting.current = false)}
          />
        )}
        {busy && busy !== "Saving" && (
          <span className="absolute inset-x-0 bottom-3 mx-auto w-fit rounded-full bg-black/70 px-3 py-1 text-xs text-white">
            {busy}… (first time loads the model)
          </span>
        )}
      </div>
      <p className="text-xs text-stone-600">
        {mode === "tap" ? "Tap the person or object you want to keep." : "Paint over leftovers to erase them, or over missing parts to bring them back."}
      </p>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          variant="ghost"
          disabled={!canUndo}
          onClick={() => {
            const prev = history.current.pop();
            setCanUndo(history.current.length > 0);
            if (prev) {
              mask.current = prev;
              draw();
            }
          }}
        >
          <Undo2 /> Undo
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            remember();
            mask.current?.fill(1);
            setDirty(true);
            draw();
          }}
        >
          <RotateCcw /> Start over
        </Button>
        <Button size="sm" className="ml-auto" disabled={!dirty || !!busy} onClick={apply}>
          {busy === "Saving" ? <Loader2 className="animate-spin" /> : null} Apply background changes
        </Button>
      </div>
    </div>
  );
}
