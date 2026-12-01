"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, Loader2, Trash2, Upload } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { addToLibrary, readLibrary, removeFromLibrary, uploadPhoto, type LibraryPhoto } from "@/lib/photo/library";

export type Picked = { src: string; aspect: number; kind: "photo" | "sticker" };
type Sticker = { src: string; name: string; aspect: number };

const url = (s: string) => (s.startsWith("/") || s.startsWith("http") ? s : `/${s}`);

/**
 * Choose a photo: from "My photos", a new upload (optionally kept in My
 * photos), or a sticker. `stickers` hides the sticker tab when false.
 */
export function PhotoPicker({
  open,
  onOpenChange,
  onPick,
  initialTab = "library",
  stickers = true,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onPick: (p: Picked) => void;
  initialTab?: "library" | "upload" | "stickers";
  stickers?: boolean;
}) {
  const [tab, setTab] = useState(initialTab);
  const [library, setLibrary] = useState<LibraryPhoto[]>([]);
  const [stickerList, setStickerList] = useState<Sticker[]>([]);
  const [keep, setKeep] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  /* eslint-disable react-hooks/set-state-in-effect -- the library lives in browser storage */
  useEffect(() => {
    if (!open) return;
    setTab(readLibrary().length || initialTab !== "library" ? initialTab : "upload");
    setLibrary(readLibrary());
    setError(null);
    const sync = () => setLibrary(readLibrary());
    window.addEventListener("photo-library", sync);
    return () => window.removeEventListener("photo-library", sync);
  }, [open, initialTab]);
  /* eslint-enable react-hooks/set-state-in-effect */

  // Stickers: our sticker set plus the illustrated props traced from artwork.
  useEffect(() => {
    if (!open || !stickers || stickerList.length) return;
    Promise.all([
      fetch("/stickers/index.json").then((r) => (r.ok ? r.json() : [])),
      fetch("/props/traced.json").then((r) => (r.ok ? r.json() : [])),
    ])
      .then(([own, traced]: [Sticker[], { file: string; id: string; width: number; height: number }[]]) =>
        setStickerList([...own, ...traced.map((t) => ({ src: t.file, name: t.id.replace(/^traced-/, "").replace(/-/g, " "), aspect: t.width / t.height }))]),
      )
      .catch(() => {});
  }, [open, stickers, stickerList.length]);

  async function upload(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) return setError("Choose a JPG, PNG or WebP photo");
    setBusy(true);
    setError(null);
    try {
      const r = await uploadPhoto(file, false);
      if (keep) addToLibrary({ src: r.src, aspect: r.aspect, cutout: false });
      onPick({ ...r, kind: "photo" });
      onOpenChange(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add to this slide</DialogTitle>
          <DialogDescription>Pick one of your photos, upload a new one, or add a sticker. You can crop, frame and position it next.</DialogDescription>
        </DialogHeader>
        <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
          <TabsList>
            <TabsTrigger value="library">My photos ({library.length})</TabsTrigger>
            <TabsTrigger value="upload">Upload</TabsTrigger>
            {stickers && <TabsTrigger value="stickers">Stickers</TabsTrigger>}
          </TabsList>
        </Tabs>

        {tab === "library" &&
          (library.length === 0 ? (
            <p className="rounded-xl bg-stone-50 p-6 text-center text-sm text-stone-600">No photos yet. Upload one and tick “Keep in My photos” to reuse it on other slides.</p>
          ) : (
            <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
              {library.map((p) => (
                <li key={p.src} className="group relative">
                  <button
                    type="button"
                    onClick={() => {
                      onPick({ src: p.src, aspect: p.aspect, kind: "photo" });
                      onOpenChange(false);
                    }}
                    className="block aspect-square w-full overflow-hidden rounded-xl bg-[repeating-conic-gradient(#eee_0%_25%,#fff_0%_50%)] bg-[length:14px_14px] ring-1 ring-stone-200 hover:ring-2 hover:ring-[#7a1230]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- user upload */}
                    <img src={url(p.src)} alt="" className="h-full w-full object-cover" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeFromLibrary(p.src)}
                    aria-label="Remove from My photos"
                    className="absolute top-1.5 right-1.5 hidden rounded-full bg-white/90 p-1 text-stone-700 shadow group-hover:block"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          ))}

        {tab === "upload" && (
          <div className="flex flex-col gap-3">
            <input ref={input} id="photo-upload" type="file" accept="image/*" className="sr-only" onChange={(e) => upload(e.target.files)} />
            <label
              htmlFor="photo-upload"
              onDragOver={(e) => {
                e.preventDefault();
                setDrag(true);
              }}
              onDragLeave={() => setDrag(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDrag(false);
                upload(e.dataTransfer.files);
              }}
              className={`flex h-48 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed text-stone-600 transition ${drag ? "border-[#7a1230] bg-[#7a1230]/5" : "border-stone-300 hover:bg-stone-50"}`}
            >
              {busy ? <Loader2 className="size-7 animate-spin" /> : <Upload className="size-7" />}
              <span className="font-medium text-stone-900">{busy ? "Uploading…" : "Drop a photo here, or click to choose"}</span>
              <span className="text-xs">JPG, PNG or WebP, up to 12 MB. Location data is removed.</span>
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} className="accent-[#7a1230]" /> Keep in My photos, to reuse on other slides
            </label>
          </div>
        )}

        {tab === "stickers" && (
          <ul className="grid grid-cols-4 gap-3 sm:grid-cols-6">
            {stickerList.map((s) => (
              <li key={s.src}>
                <button
                  type="button"
                  onClick={() => {
                    onPick({ src: s.src, aspect: s.aspect, kind: "sticker" });
                    onOpenChange(false);
                  }}
                  title={s.name}
                  className="flex aspect-square w-full items-center justify-center rounded-xl bg-stone-50 p-2 ring-1 ring-stone-200 hover:ring-2 hover:ring-[#7a1230]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- sticker art */}
                  <img src={url(s.src)} alt={s.name} className="max-h-full max-w-full object-contain" />
                </button>
              </li>
            ))}
          </ul>
        )}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            <ImagePlus className="mr-1 inline size-4" />
            {error}
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}
