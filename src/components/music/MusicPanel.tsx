"use client";

import { Music2, Pause, Play, Repeat, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { trackSrc, type MusicTrack } from "@/lib/music/types";
import type { MusicSettings } from "@/remotion/schema";
import { MusicLibrary } from "./MusicLibrary";
import { usePreviewAudio } from "./usePreviewAudio";
import { Waveform } from "./Waveform";

export type MusicState = (MusicSettings & { track: MusicTrack }) | null;

const fmt = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, "0")}`;

/** A selection for `track` that covers the video, clamped to the track. */
export function initialMusic(track: MusicTrack, videoSeconds: number, start = 0): MusicState {
  const s = Math.min(start, Math.max(0, track.duration - 3));
  return {
    track,
    trackId: track.id,
    title: track.title,
    src: trackSrc(track),
    start: s,
    end: Math.min(track.duration, s + videoSeconds + 0.5),
    fadeIn: 1,
    fadeOut: 2,
    volume: 0.8,
  };
}

function Slider({ label, value, min, max, step, unit, onChange }: { label: string; value: number; min: number; max: number; step: number; unit: string; onChange: (v: number) => void }) {
  return (
    <label className="flex flex-col gap-1 text-xs text-stone-600">
      <span className="flex justify-between">
        {label}
        <span className="tabular-nums">
          {unit === "%" ? Math.round(value * 100) : value.toFixed(1)}
          {unit}
        </span>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="accent-[#9b2335]" />
    </label>
  );
}

export function MusicPanel({
  tracks,
  music,
  onChange,
  videoSeconds,
  suggestedEvent,
}: {
  tracks: MusicTrack[];
  music: MusicState;
  onChange: (m: MusicState) => void;
  videoSeconds: number;
  suggestedEvent?: string;
}) {
  const [open, setOpen] = useState(false);
  const preview = usePreviewAudio();
  const length = music ? music.end - music.start : 0;
  const loops = music && length < videoSeconds;

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-xs font-semibold tracking-widest text-stone-500 uppercase">Music</h2>
      {music ? (
        <div className="flex flex-col gap-3 rounded-xl bg-stone-50 p-3 ring-1 ring-stone-200">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              className="rounded-full"
              aria-label="Play the selected part"
              onClick={() => preview.play("trim", music.src, music.start, music.end, music.volume)}
            >
              {preview.playing === "trim" ? <Pause /> : <Play />}
            </Button>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{music.title}</p>
              <p className="text-xs text-stone-500 tabular-nums">
                {fmt(music.start)} to {fmt(music.end)} · {length.toFixed(1)}s of {music.track.duration}s
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
              Change
            </Button>
            <Button variant="ghost" size="icon-sm" aria-label="Remove music" onClick={() => onChange(null)}>
              <Trash2 />
            </Button>
          </div>

          <Waveform
            peaks={music.track.peaks}
            duration={music.track.duration}
            selection={{ start: music.start, end: music.end }}
            playhead={preview.playing === "trim" ? preview.time : null}
            onSelectionChange={(start, end) => onChange({ ...music, start, end })}
          />
          <p className="-mt-1 text-[11px] text-stone-500">
            Drag the edges to trim, or drag the shaded part to choose a different section. Your video is {videoSeconds.toFixed(1)}s long.
          </p>
          {loops && (
            <p className="flex items-center gap-1.5 text-[11px] text-amber-700">
              <Repeat className="size-3" /> The selection is shorter than the video, so it will repeat.
            </p>
          )}

          <div className="grid grid-cols-3 gap-3">
            <Slider label="Fade in" value={music.fadeIn} min={0} max={5} step={0.5} unit="s" onChange={(fadeIn) => onChange({ ...music, fadeIn })} />
            <Slider label="Fade out" value={music.fadeOut} min={0} max={6} step={0.5} unit="s" onChange={(fadeOut) => onChange({ ...music, fadeOut })} />
            <Slider label="Volume" value={music.volume} min={0} max={1} step={0.05} unit="%" onChange={(volume) => onChange({ ...music, volume })} />
          </div>
          <Button variant="ghost" size="sm" className="self-start" onClick={() => onChange({ ...music, start: 0, end: Math.min(music.track.duration, videoSeconds + 0.5) })}>
            Fit to video length
          </Button>
        </div>
      ) : (
        <Button variant="outline" onClick={() => setOpen(true)} className="justify-start">
          <Music2 /> Add music
        </Button>
      )}
      <p className="text-[11px] text-stone-500">Unmute the preview (speaker icon under the video) to hear it with the animation.</p>

      {open && (
        <MusicLibrary
          tracks={tracks}
          selectedId={music?.trackId}
          preview={preview}
          initialEvent={suggestedEvent}
          onClose={() => {
            preview.stop();
            setOpen(false);
          }}
          onPick={(t) => {
            preview.stop();
            onChange(initialMusic(t, videoSeconds));
            setOpen(false);
          }}
        />
      )}
    </section>
  );
}
