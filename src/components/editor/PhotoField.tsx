"use client";

import { useRef, useState } from "react";
import { ImagePlus, Loader2, Trash2, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { removeBackground } from "@/lib/photo/removeBackground";

/**
 * Add the couple's (or baby's, or family's) photo. Optionally cut the people
 * out of the background in the browser before uploading.
 */
export function PhotoField({ value, onChange }: { value?: string; onChange: (url: string | null) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState<null | "upload" | "cutout">(null);
  const [error, setError] = useState<string | null>(null);

  async function upload(blob: Blob, cutout: boolean) {
    const form = new FormData();
    form.set("file", new File([blob], cutout ? "photo.png" : "photo", { type: blob.type }));
    form.set("cutout", String(cutout));
    const res = await fetch("/api/photos", { method: "POST", body: form });
    const body = await res.json();
    if (!res.ok) throw new Error(body.error ?? "Upload failed");
    onChange(body.url);
  }

  async function choose(f: File) {
    setError(null);
    setFile(f);
    setBusy("upload");
    try {
      await upload(f, false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(null);
    }
  }

  async function cutout() {
    if (!file) return;
    setError(null);
    setBusy("cutout");
    try {
      await upload(await removeBackground(file), true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't remove the background");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        aria-label="Choose a photo"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) choose(f);
          e.target.value = "";
        }}
      />
      {value ? (
        <div className="flex items-center gap-4">
          <div className="size-24 shrink-0 overflow-hidden rounded-xl bg-[repeating-conic-gradient(#eee_0%_25%,#fff_0%_50%)] bg-[length:16px_16px] ring-1 ring-stone-200">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={value} alt="Your photo" className="size-full object-cover" />
          </div>
          <div className="flex flex-col items-start gap-2">
            <Button variant="outline" size="sm" onClick={() => input.current?.click()} disabled={!!busy}>
              <ImagePlus /> Change photo
            </Button>
            {file && !value.includes("-cutout") && (
              <Button variant="outline" size="sm" onClick={cutout} disabled={!!busy}>
                {busy === "cutout" ? <Loader2 className="animate-spin" /> : <Wand2 />} Remove background
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={() => onChange(null)} disabled={!!busy}>
              <Trash2 /> Remove
            </Button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => input.current?.click()}
          disabled={!!busy}
          className="flex flex-col items-center gap-2 rounded-xl border-2 border-dashed border-stone-300 bg-stone-50 px-4 py-6 text-sm text-stone-600 transition hover:border-[#b8860b] hover:bg-amber-50/50 focus-visible:outline-2 focus-visible:outline-[#b8860b]"
        >
          {busy ? <Loader2 className="size-6 animate-spin" aria-hidden /> : <ImagePlus className="size-6 text-[#9b2335]" aria-hidden />}
          <span className="font-medium text-stone-800">{busy ? "Uploading…" : "Add a photo"}</span>
          <span className="text-xs">JPG or PNG, up to 12 MB. It appears on a Photo slide.</span>
        </button>
      )}
      {busy === "cutout" && <p className="text-xs text-stone-500">Removing the background on your device… the first time takes a few seconds.</p>}
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
      <p className="text-[11px] text-stone-500">Your photo is used only to make your invite. Background removal runs on your device.</p>
    </div>
  );
}
