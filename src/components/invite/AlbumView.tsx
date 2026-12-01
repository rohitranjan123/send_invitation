"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, Download, ImagePlus, Loader2, X } from "lucide-react";
import type { AlbumPhoto } from "@/lib/invites/album";

const NAME_KEY = "album-name";

/** Shrink a phone photo before upload: quicker on venue Wi-Fi, and HEIC becomes JPEG. */
async function shrink(file: File): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, 2400 / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.88));
    return blob ?? file;
  } catch {
    return file;
  }
}

/** The shared album guests add to during and after the celebration. */
export function AlbumView({ slug, names, initialOpen }: { slug: string; names: string; initialOpen: boolean }) {
  const [photos, setPhotos] = useState<AlbumPhoto[] | null>(null);
  const [open, setOpen] = useState(initialOpen);
  const [name, setName] = useState("");
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<number | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const load = useCallback(() => {
    fetch(`/api/invites/${slug}/album`)
      .then((r) => r.json())
      .then((b) => {
        setPhotos(b.photos ?? []);
        setOpen(b.open !== false);
      })
      .catch(() => {});
  }, [slug]);

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- the name lives in browser storage
      setName(localStorage.getItem(NAME_KEY) ?? "");
    } catch {
      // ignore
    }
    load();
    const t = setInterval(load, 30_000);
    return () => clearInterval(t);
  }, [load]);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    try {
      localStorage.setItem(NAME_KEY, name.trim());
    } catch {
      // ignore
    }
    const list = Array.from(files).slice(0, 30);
    let failed = 0;
    setProgress({ done: 0, total: list.length });
    for (const [i, file] of list.entries()) {
      const form = new FormData();
      form.set("file", await shrink(file), "photo.jpg");
      form.set("by", name.trim());
      const res = await fetch(`/api/invites/${slug}/album`, { method: "POST", body: form }).catch(() => null);
      if (!res?.ok) {
        failed++;
        const body = await res?.json().catch(() => ({}));
        if (body?.error) setError(body.error);
      }
      setProgress({ done: i + 1, total: list.length });
    }
    setProgress(null);
    if (failed && !error) setError(`${failed} photo${failed === 1 ? "" : "s"} couldn't be added.`);
    if (input.current) input.current.value = "";
    load();
  }

  const current = view !== null && photos ? photos[view] : null;
  const step = useCallback((d: number) => setView((v) => (v === null || !photos ? v : (v + d + photos.length) % photos.length)), [photos]);

  useEffect(() => {
    if (view === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setView(null);
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [view, step]);

  return (
    <div className="min-h-screen bg-[#fbf7f1] text-stone-900">
      <main className="mx-auto flex max-w-5xl flex-col gap-8 px-5 py-10">
        <Link href={`/i/${slug}`} className="inline-flex w-fit items-center gap-1.5 text-sm text-stone-600 hover:text-stone-900">
          <ArrowLeft className="size-4" aria-hidden /> Back to the invitation
        </Link>
        <header className="flex flex-col items-center gap-3 text-center">
          <p className="text-xs font-semibold tracking-[0.3em] text-[#9b2335] uppercase">Photo album</p>
          <h1 className="font-display text-5xl leading-[1.05]">{names}</h1>
          <p className="max-w-md text-stone-600">
            {photos?.length ? `${photos.length} photo${photos.length === 1 ? "" : "s"} shared by family and friends.` : "Add the moments you captured, so the family has them all in one place."}
          </p>
        </header>

        {open ? (
          <section aria-label="Add photos" className="mx-auto flex w-full max-w-md flex-col gap-3 rounded-3xl bg-white p-5 ring-1 ring-stone-900/5">
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              Your name
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={60}
                autoComplete="name"
                placeholder="So the family knows who shared it"
                className="h-11 rounded-xl bg-stone-50 px-4 font-normal ring-1 ring-stone-900/10 outline-none focus-visible:ring-2 focus-visible:ring-[#9b2335]"
              />
            </label>
            <input ref={input} type="file" accept="image/*" multiple className="sr-only" id="album-files" onChange={(e) => upload(e.target.files)} disabled={!!progress} />
            <label
              htmlFor="album-files"
              className={`inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-br from-[#9b2335] to-[#6b1020] font-medium text-amber-50 shadow-[0_12px_30px_-12px_rgba(107,16,32,0.7)] hover:brightness-110 focus-within:ring-2 ${progress ? "pointer-events-none opacity-70" : ""}`}
            >
              {progress ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <ImagePlus className="size-4" aria-hidden />}
              {progress ? `Adding ${progress.done} of ${progress.total}…` : "Add your photos"}
            </label>
            <p className="text-center text-xs text-stone-500">Up to 30 at a time. Location and camera details are removed.</p>
            <p role="status" aria-live="polite" className="sr-only">
              {progress ? `Uploaded ${progress.done} of ${progress.total}` : ""}
            </p>
            {error && (
              <p role="alert" className="text-center text-sm text-[#9b2335]">
                {error}
              </p>
            )}
          </section>
        ) : (
          <p className="text-center text-sm text-stone-600">The family has closed the album to new photos.</p>
        )}

        {photos === null ? (
          <div className="columns-2 gap-3 sm:columns-3 lg:columns-4">
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className="mb-3 aspect-[3/4] animate-pulse rounded-2xl bg-stone-200/70" />
            ))}
          </div>
        ) : photos.length === 0 ? null : (
          <ul className="columns-2 gap-3 sm:columns-3 lg:columns-4">
            {photos.map((p, i) => (
              <li key={p.id} className="mb-3 break-inside-avoid">
                <button type="button" onClick={() => setView(i)} className="group block w-full overflow-hidden rounded-2xl bg-stone-200 ring-[#9b2335] outline-none focus-visible:ring-2">
                  {/* eslint-disable-next-line @next/next/no-img-element -- served from our own API, already sized */}
                  <img
                    src={`/api/invites/${slug}/album/${p.id}-t.webp`}
                    alt={p.by ? `Photo shared by ${p.by}` : "Shared photo"}
                    width={p.width}
                    height={p.height}
                    loading="lazy"
                    className="h-auto w-full transition duration-300 group-hover:scale-[1.02]"
                  />
                </button>
                {p.by && <p className="mt-1 px-1 text-xs text-stone-500">{p.by}</p>}
              </li>
            ))}
          </ul>
        )}
      </main>

      {current && view !== null && (
        <div role="dialog" aria-modal="true" aria-label={current.by ? `Photo shared by ${current.by}` : "Photo"} className="fixed inset-0 z-50 flex flex-col bg-black/95 text-white">
          <div className="flex items-center gap-2 p-3">
            <p className="flex-1 truncate text-sm text-white/80">
              {view + 1} of {photos!.length}
              {current.by && ` · ${current.by}`}
            </p>
            <a href={`/api/invites/${slug}/album/${current.id}.webp?download`} className="inline-flex size-10 items-center justify-center rounded-full hover:bg-white/10" aria-label="Download this photo">
              <Download className="size-5" aria-hidden />
            </a>
            <button type="button" onClick={() => setView(null)} className="inline-flex size-10 items-center justify-center rounded-full hover:bg-white/10" aria-label="Close" autoFocus>
              <X className="size-5" aria-hidden />
            </button>
          </div>
          <div className="relative flex min-h-0 flex-1 items-center justify-center px-2 pb-6">
            {/* eslint-disable-next-line @next/next/no-img-element -- full-size album photo */}
            <img src={`/api/invites/${slug}/album/${current.id}.webp`} alt={current.by ? `Photo shared by ${current.by}` : "Shared photo"} className="max-h-full max-w-full object-contain" />
            {photos!.length > 1 && (
              <>
                <button type="button" onClick={() => step(-1)} className="absolute left-2 inline-flex size-11 items-center justify-center rounded-full bg-black/40 hover:bg-black/60" aria-label="Previous photo">
                  <ChevronLeft className="size-6" aria-hidden />
                </button>
                <button type="button" onClick={() => step(1)} className="absolute right-2 inline-flex size-11 items-center justify-center rounded-full bg-black/40 hover:bg-black/60" aria-label="Next photo">
                  <ChevronRight className="size-6" aria-hidden />
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
