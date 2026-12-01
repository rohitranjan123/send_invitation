"use client";

import { useMemo, useRef, useState } from "react";
import { Check, Loader2, Pause, Play, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { trackSrc, type MusicTrack } from "@/lib/music/types";
import type { usePreviewAudio } from "./usePreviewAudio";
import { Waveform } from "./Waveform";

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
const label = (s: string) => s.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());

type Props = {
  tracks: MusicTrack[];
  selectedId?: string;
  preview: ReturnType<typeof usePreviewAudio>;
  onPick: (t: MusicTrack) => void;
  onClose: () => void;
  /** Suggested event, e.g. "haldi" for the Haldi template. */
  initialEvent?: string;
};

/** Browse the library by event and mood, listen, and pick; or upload your own. */
export function MusicLibrary({ tracks, selectedId, preview, onPick, onClose, initialEvent }: Props) {
  const [event, setEvent] = useState(initialEvent && tracks.some((t) => t.events.includes(initialEvent)) ? initialEvent : "all");
  const [mood, setMood] = useState("all");
  const [q, setQ] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [rights, setRights] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const events = useMemo(() => [...new Set(tracks.flatMap((t) => t.events))].sort(), [tracks]);
  const moods = useMemo(
    () => [...new Set(tracks.filter((t) => event === "all" || t.events.includes(event)).flatMap((t) => t.moods))].sort(),
    [tracks, event],
  );
  const list = tracks.filter((t) => {
    if (event !== "all" && !t.events.includes(event)) return false;
    if (mood !== "all" && !t.moods.includes(mood)) return false;
    const hay = `${t.title} ${t.raga ?? ""} ${t.instruments.join(" ")} ${t.style}`.toLowerCase();
    return q.toLowerCase().split(/\s+/).every((w) => hay.includes(w));
  });

  async function upload(file: File) {
    setUploading(true);
    setUploadError(null);
    const form = new FormData();
    form.set("file", file);
    form.set("rightsConfirmed", String(rights));
    const res = await fetch("/api/music/upload", { method: "POST", body: form });
    const body = await res.json();
    setUploading(false);
    if (!res.ok) return setUploadError(body.error ?? "Upload failed");
    onPick(body as MusicTrack);
  }

  const chip = (active: boolean) =>
    `rounded-full px-3 py-1 text-xs ring-1 whitespace-nowrap transition-colors ${active ? "bg-stone-900 text-white ring-stone-900" : "bg-white text-stone-700 ring-stone-200 hover:bg-stone-100"}`;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center" onClick={onClose}>
      <div
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Choose music"
      >
        <div className="flex items-center gap-3 border-b border-stone-200 px-5 py-4">
          <h2 className="font-medium">Choose music</h2>
          <span className="text-xs text-stone-500">{tracks.length} tracks</span>
          <Button variant="ghost" size="icon-sm" className="ml-auto" onClick={onClose} aria-label="Close">
            <X />
          </Button>
        </div>

        <div className="flex flex-col gap-3 border-b border-stone-200 px-5 py-3">
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            <button className={chip(event === "all")} onClick={() => setEvent("all")}>
              All events
            </button>
            {events.map((e) => (
              <button key={e} className={chip(event === e)} onClick={() => { setEvent(e); setMood("all"); }}>
                {label(e)}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <div className="flex flex-1 gap-1.5 overflow-x-auto pb-1">
              <button className={chip(mood === "all")} onClick={() => setMood("all")}>
                Any mood
              </button>
              {moods.map((m) => (
                <button key={m} className={chip(mood === m)} onClick={() => setMood(m)}>
                  {label(m)}
                </button>
              ))}
            </div>
            <Input placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} className="w-36" />
          </div>
        </div>

        <ul className="flex-1 divide-y divide-stone-100 overflow-y-auto">
          {list.map((t) => {
            const isPlaying = preview.playing === t.id;
            return (
              <li key={t.id} className={`flex items-center gap-3 px-5 py-2.5 ${selectedId === t.id ? "bg-amber-50" : ""}`}>
                <Button
                  variant="outline"
                  size="icon"
                  className="rounded-full"
                  aria-label={isPlaying ? `Pause ${t.title}` : `Play ${t.title}`}
                  onClick={() => preview.play(t.id, trackSrc(t), 0)}
                >
                  {isPlaying ? <Pause /> : <Play />}
                </Button>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{t.title}</p>
                  <p className="truncate text-xs text-stone-500">
                    {[t.artist ? `by ${t.artist}` : null, t.instruments.slice(0, 3).join(", "), t.raga, t.bpm ? `${t.bpm} bpm` : null, t.moods.slice(0, 2).join(", ")].filter(Boolean).join(" · ")}
                  </p>
                  <div className="mt-1 hidden sm:block">
                    <Waveform peaks={t.peaks} duration={t.duration} height={18} playhead={isPlaying ? preview.time : null} />
                  </div>
                </div>
                <span className="text-xs text-stone-500 tabular-nums">{fmt(t.duration)}</span>
                <Button size="sm" variant={selectedId === t.id ? "secondary" : "default"} onClick={() => onPick(t)}>
                  {selectedId === t.id ? <Check /> : null}
                  {selectedId === t.id ? "Selected" : "Use"}
                </Button>
              </li>
            );
          })}
          {list.length === 0 && <li className="px-5 py-8 text-sm text-stone-500">No tracks match these filters.</li>}
        </ul>

        <div className="flex flex-col gap-2 border-t border-stone-200 bg-stone-50 px-5 py-3">
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-xs text-stone-600">
              <input type="checkbox" checked={rights} onChange={(e) => setRights(e.target.checked)} />
              I own this song or have permission to use it
            </label>
            <input
              ref={fileRef}
              type="file"
              accept="audio/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) upload(f);
                e.target.value = "";
              }}
            />
            <Button variant="outline" size="sm" className="ml-auto" disabled={!rights || uploading} onClick={() => fileRef.current?.click()}>
              {uploading ? <Loader2 className="animate-spin" /> : <Upload />}
              Upload your own
            </Button>
          </div>
          {uploadError && <p className="text-xs text-destructive">{uploadError}</p>}
        </div>
      </div>
    </div>
  );
}
