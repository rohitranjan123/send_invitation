"use client";

import { useRef, useState } from "react";
import { ImagePlus, Loader2, Pencil, RotateCw, Scissors, Trash2, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BackgroundTool } from "@/components/editor/photos/BackgroundTool";
import { imageAspect, saveLibrary, uploadPhoto, type LibraryPhoto } from "@/lib/photo/library";

const MAX_PHOTOS = 200;

/** Turn a photo a quarter turn clockwise and upload the result. */
async function rotated(p: LibraryPhoto): Promise<{ src: string; aspect: number }> {
  const img = await new Promise<HTMLImageElement>((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = () => rej(new Error("Couldn't open the photo"));
    i.src = p.src;
  });
  const c = document.createElement("canvas");
  c.width = img.naturalHeight;
  c.height = img.naturalWidth;
  const ctx = c.getContext("2d")!;
  ctx.translate(c.width / 2, c.height / 2);
  ctx.rotate(Math.PI / 2);
  ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
  const blob = await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("Couldn't rotate"))), p.cutout ? "image/png" : "image/jpeg", 0.92));
  return uploadPhoto(blob, p.cutout);
}

/** "My photos" on the account: add more, edit (background, rotate) and delete. */
export function MyPhotos({ initial }: { initial: LibraryPhoto[] }) {
  const [photos, setPhotos] = useState(initial);
  const [editing, setEditing] = useState<LibraryPhoto | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<LibraryPhoto | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  async function commit(next: LibraryPhoto[], message: string) {
    const before = photos;
    setPhotos(next);
    setError(null);
    try {
      await saveLibrary(next);
      setNotice(message);
    } catch (e) {
      setPhotos(before);
      setError(e instanceof Error ? e.message : "Couldn't save");
    }
  }

  async function add(files: FileList | null) {
    const list = [...(files ?? [])].filter((f) => f.type.startsWith("image/")).slice(0, Math.max(0, MAX_PHOTOS - photos.length));
    if (!list.length) return;
    setBusy("upload");
    setError(null);
    const added: LibraryPhoto[] = [];
    try {
      for (const f of list) {
        const r = await uploadPhoto(f, false);
        added.push({ src: r.src, aspect: r.aspect, cutout: false, at: Date.now() });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      if (input.current) input.current.value = "";
    }
    if (added.length) {
      const seen = new Set(added.map((p) => p.src));
      await commit([...added, ...photos.filter((p) => !seen.has(p.src))], added.length === 1 ? "Photo added" : `${added.length} photos added`);
    }
    setBusy(null);
  }

  // An edit makes a new file; it takes the old photo's place in the list.
  async function replace(old: LibraryPhoto, r: { src: string; aspect: number }, patch: Partial<LibraryPhoto>, message: string) {
    const next = photos.map((p) => (p.src === old.src ? { ...p, ...patch, src: r.src, aspect: r.aspect, at: Date.now() } : p));
    await commit(next, message);
    setEditing((e) => (e && e.src === old.src ? { ...e, ...patch, src: r.src, aspect: r.aspect } : e));
  }

  async function rotate(p: LibraryPhoto) {
    setBusy("rotate");
    setError(null);
    try {
      await replace(p, await rotated(p), { original: undefined }, "Photo rotated");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't rotate");
    }
    setBusy(null);
  }

  return (
    <div className="flex flex-col gap-4 rounded-2xl bg-white p-5 ring-1 ring-stone-200 md:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-medium">
            My photos <span className="text-stone-500">({photos.length})</span>
          </h3>
          <p className="text-sm text-stone-600">Use these in any invite, on any device where you&apos;re signed in.</p>
        </div>
        <input ref={input} id="acc-photo-upload" type="file" accept="image/jpeg,image/png,image/webp,image/heic" multiple className="sr-only" onChange={(e) => add(e.target.files)} />
        <Button onClick={() => input.current?.click()} disabled={busy === "upload" || photos.length >= MAX_PHOTOS} className="bg-stone-900 text-white hover:bg-stone-800">
          {busy === "upload" ? <Loader2 className="animate-spin" /> : <ImagePlus />} Upload photos
        </Button>
      </div>

      {photos.length === 0 ? (
        <button
          type="button"
          onClick={() => input.current?.click()}
          className="flex flex-col items-center gap-2 rounded-xl border-2 border-dashed border-stone-300 p-8 text-sm text-stone-600 hover:border-stone-400 hover:bg-stone-50"
        >
          <ImagePlus className="size-6 text-stone-400" aria-hidden />
          Add your first photos. JPG, PNG or WebP, up to 12 MB each.
        </button>
      ) : (
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-6">
          {photos.map((p, i) => (
            <li key={p.src} className="group relative">
              <div className="aspect-square overflow-hidden rounded-xl bg-[repeating-conic-gradient(#eee_0%_25%,#fff_0%_50%)] bg-[length:12px_12px] ring-1 ring-stone-200">
                {/* eslint-disable-next-line @next/next/no-img-element -- user photo */}
                <img src={p.src} alt={`My photo ${i + 1}${p.cutout ? ", background removed" : ""}`} className="h-full w-full object-cover" />
              </div>
              <div className="mt-1.5 flex justify-center gap-1">
                <button
                  type="button"
                  onClick={() => setEditing(p)}
                  aria-label={`Edit photo ${i + 1}`}
                  className="flex size-8 items-center justify-center rounded-lg text-stone-600 ring-1 ring-stone-200 hover:bg-stone-50 hover:text-stone-900"
                >
                  <Pencil className="size-3.5" aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(p)}
                  aria-label={`Delete photo ${i + 1}`}
                  className="flex size-8 items-center justify-center rounded-lg text-stone-600 ring-1 ring-stone-200 hover:bg-red-50 hover:text-red-700"
                >
                  <Trash2 className="size-3.5" aria-hidden />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <p aria-live="polite" className="text-sm">
        {error ? <span className="text-destructive">{error}</span> : notice ? <span className="text-emerald-800">{notice}</span> : null}
      </p>

      {/* Edit: background and rotation */}
      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-h-[94vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit photo</DialogTitle>
            <DialogDescription>Remove the background or turn the photo. Changes save to My photos; invites already using the old version keep it.</DialogDescription>
          </DialogHeader>
          {editing && (
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => rotate(editing)} disabled={busy === "rotate"}>
                  {busy === "rotate" ? <Loader2 className="animate-spin" /> : <RotateCw />} Rotate
                </Button>
                {editing.cutout && editing.original && (
                  <Button
                    variant="outline"
                    onClick={async () => replace(editing, { src: editing.original!, aspect: await imageAspect(editing.original!) }, { cutout: false, original: undefined }, "Background restored")}
                  >
                    <Undo2 /> Restore original
                  </Button>
                )}
              </div>
              <div className="flex flex-col gap-2">
                <p className="flex items-center gap-1.5 text-sm font-medium">
                  <Scissors className="size-4" aria-hidden /> Remove the background
                </p>
                <BackgroundTool
                  key={editing.src}
                  original={editing.original ?? editing.src}
                  current={editing.src}
                  onApply={(r) => replace(editing, r, { cutout: true, original: editing.original ?? (editing.cutout ? undefined : editing.src) }, "Background removed")}
                />
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <Dialog open={!!confirmDelete} onOpenChange={(o) => !o && setConfirmDelete(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete this photo?</DialogTitle>
            <DialogDescription>It leaves My photos on all your devices. Invites that already use it are not changed.</DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirmDelete(null)}>
              Keep it
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                const p = confirmDelete!;
                setConfirmDelete(null);
                void commit(
                  photos.filter((x) => x.src !== p.src),
                  "Photo deleted",
                );
              }}
            >
              <Trash2 /> Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
