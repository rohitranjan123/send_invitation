"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Copy, ImagePlus, Move, Pencil, Sticker, Trash2, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { newPhotoItem, type PhotoItem } from "@/remotion/photos";
import type { Template } from "@/remotion/schema";
import type { Project, Slide } from "@/remotion/slides";
import { ArrangeDialog } from "./ArrangeDialog";
import { PhotoEditor } from "./PhotoEditor";
import { PhotoPicker, type Picked } from "./PhotoPicker";
import { BackgroundTool } from "./BackgroundTool";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { addToLibrary } from "@/lib/photo/library";

const MAX = 10;
const url = (s: string) => (s.startsWith("/") || s.startsWith("http") ? s : `/${s}`);

/**
 * This slide's pictures: the frame photo (on photo slides) plus any number
 * of photos and stickers, each editable and arranged in layers.
 */
export function SlidePhotos({ template, project, slide, onChange }: { template: Template; project: Project; slide: Slide; onChange: (s: Slide) => void }) {
  const [picker, setPicker] = useState<null | "add" | "sticker" | "main">(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [arranging, setArranging] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [cutMain, setCutMain] = useState(false);
  const photos = slide.photos;
  const setPhotos = (p: PhotoItem[]) => onChange({ ...slide, photos: p });
  const topZ = photos.reduce((m, p) => Math.max(m, p.z), -1) + 1;
  const editItem = photos.find((p) => p.id === editing) ?? null;
  const usesFrame = slide.type === "photo";
  const mainPhoto = slide.values.photo === "none" ? "" : slide.values.photo || project.globals.photo || "";

  const onPick = (p: Picked) => {
    if (picker === "main") {
      onChange({ ...slide, values: { ...slide.values, photo: p.src } });
      return;
    }
    const item = newPhotoItem(p.src, p.aspect, p.kind, topZ);
    setPhotos([...photos, item]);
    setSelected(item.id);
    // Open the editor for new photos, so cropping and framing come straight away.
    if (p.kind === "photo") setEditing(item.id);
    else setArranging(true);
  };

  const move = (id: string, dir: 1 | -1) => {
    const sorted = [...photos].sort((a, b) => a.z - b.z);
    const i = sorted.findIndex((p) => p.id === id);
    const j = i + dir;
    if (j < 0 || j >= sorted.length) return;
    const zs = sorted.map((_, k) => k);
    [zs[i], zs[j]] = [zs[j], zs[i]];
    setPhotos(photos.map((p) => ({ ...p, z: zs[sorted.findIndex((s) => s.id === p.id)] })));
  };

  return (
    <section className="flex flex-col gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200">
      <div className="flex items-start gap-3">
        <div className="flex-1">
          <h3 className="text-xs font-semibold tracking-widest text-stone-600 uppercase">Photos and stickers</h3>
          <p className="mt-1 text-xs text-stone-600">Add your own photos to this slide, frame them, and stack them in any order.</p>
        </div>
        {photos.length > 0 && (
          <Button size="sm" variant="outline" onClick={() => setArranging(true)}>
            <Move /> Arrange on slide
          </Button>
        )}
      </div>

      {usesFrame && (
        <div className="flex items-center gap-3 rounded-xl bg-stone-50 p-3 ring-1 ring-stone-200">
          <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[repeating-conic-gradient(#eee_0%_25%,#fff_0%_50%)] bg-[length:12px_12px] ring-1 ring-stone-200">
            {mainPhoto ? (
              // eslint-disable-next-line @next/next/no-img-element -- user upload
              <img src={url(mainPhoto)} alt="Photo in the frame" className="h-full w-full object-cover" />
            ) : (
              <ImagePlus className="size-6 text-stone-400" aria-hidden />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-stone-900">Photo in the design&apos;s frame</p>
            <p className="text-xs text-stone-600">{mainPhoto ? (slide.values.photo ? "Chosen for this slide" : "Shared with other photo slides") : "None yet"}</p>
          </div>
          <div className="flex flex-wrap justify-end gap-1.5">
            <Button size="sm" variant="outline" onClick={() => setPicker("main")}>
              {mainPhoto ? "Change" : "Add photo"}
            </Button>
            {mainPhoto && (
              <>
                <Button size="sm" variant="outline" onClick={() => setCutMain(true)}>
                  <Wand2 /> Background
                </Button>
                <Button size="sm" variant="ghost" aria-label="Remove frame photo" onClick={() => onChange({ ...slide, values: { ...slide.values, photo: "none" } })}>
                  <Trash2 />
                </Button>
              </>
            )}
          </div>
        </div>
      )}

      {photos.length > 0 && (
        <ul className="flex flex-col gap-1.5">
          {[...photos]
            .sort((a, b) => b.z - a.z)
            .map((p, i, arr) => (
              <li key={p.id} className="flex items-center gap-3 rounded-xl p-1.5 ring-1 ring-stone-200">
                <div className="size-12 shrink-0 overflow-hidden rounded-lg bg-[repeating-conic-gradient(#eee_0%_25%,#fff_0%_50%)] bg-[length:12px_12px]">
                  {/* eslint-disable-next-line @next/next/no-img-element -- thumbnail */}
                  <img src={url(p.src)} alt="" className="h-full w-full object-contain" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-stone-900">{p.kind === "sticker" ? "Sticker" : "Photo"}</p>
                  <p className="text-xs text-stone-600">
                    Layer {arr.length - i} · {p.front ? "in front of text" : "behind text"}
                  </p>
                </div>
                <Button size="icon-sm" variant="ghost" aria-label="Bring forward" disabled={i === 0} onClick={() => move(p.id, 1)}>
                  <ArrowUp />
                </Button>
                <Button size="icon-sm" variant="ghost" aria-label="Send backward" disabled={i === arr.length - 1} onClick={() => move(p.id, -1)}>
                  <ArrowDown />
                </Button>
                <Button size="sm" variant="outline" onClick={() => setEditing(p.id)}>
                  <Pencil /> Edit
                </Button>
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label="Duplicate"
                  disabled={photos.length >= MAX}
                  onClick={() => setPhotos([...photos, { ...p, id: `${p.kind}-${Date.now().toString(36)}`, x: Math.min(95, p.x + 4), y: Math.min(95, p.y + 3), z: topZ }])}
                >
                  <Copy />
                </Button>
                <Button size="icon-sm" variant="ghost" aria-label="Remove" onClick={() => setPhotos(photos.filter((x) => x.id !== p.id))}>
                  <Trash2 />
                </Button>
              </li>
            ))}
        </ul>
      )}

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" disabled={photos.length >= MAX} onClick={() => setPicker("add")}>
          <ImagePlus /> Add photo
        </Button>
        <Button variant="outline" disabled={photos.length >= MAX} onClick={() => setPicker("sticker")}>
          <Sticker /> Add sticker
        </Button>
      </div>

      <PhotoPicker
        open={picker !== null}
        onOpenChange={(o) => !o && setPicker(null)}
        onPick={onPick}
        initialTab={picker === "sticker" ? "stickers" : "library"}
        stickers={picker !== "main"}
      />
      {editItem && (
        <PhotoEditor
          key={editItem.id}
          item={editItem}
          open
          onOpenChange={(o) => !o && setEditing(null)}
          onChange={(it) => setPhotos(photos.map((p) => (p.id === it.id ? it : p)))}
        />
      )}
      <ArrangeDialog
        open={arranging}
        onOpenChange={setArranging}
        template={template}
        project={project}
        slide={slide}
        onChange={setPhotos}
        selectedId={selected}
        onSelect={setSelected}
      />
      {usesFrame && mainPhoto && (
        <Dialog open={cutMain} onOpenChange={setCutMain}>
          <DialogContent className="max-h-[94vh] overflow-y-auto sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>Remove the background</DialogTitle>
              <DialogDescription>Tap the people to keep, or use the brushes. The result fills the design&apos;s frame.</DialogDescription>
            </DialogHeader>
            <BackgroundTool
              original={slide.values.photoOriginal || mainPhoto}
              current={mainPhoto}
              onApply={(r) => {
                onChange({ ...slide, values: { ...slide.values, photo: r.src, photoOriginal: slide.values.photoOriginal || mainPhoto } });
                addToLibrary({ src: r.src, original: slide.values.photoOriginal || mainPhoto, aspect: r.aspect, cutout: true });
                setCutMain(false);
              }}
            />
          </DialogContent>
        </Dialog>
      )}
    </section>
  );
}
