/** One entry of public/music/library.json (or an upload). */
export type MusicTrack = {
  id: string;
  style: string;
  title: string;
  raga: string | null;
  bpm: number | null;
  tala: string | null;
  events: string[];
  moods: string[];
  instruments: string[];
  /** Credit for imported tracks (Pixabay asks for none, but appreciates it). */
  artist?: string | null;
  /** Path under /public, e.g. "music/tracks/shehnai-1.mp3", or an /api URL for uploads. */
  file: string;
  duration: number;
  /** 0..1 loudness envelope for drawing the waveform. */
  peaks: number[];
  source: { type: "generated" | "imported" | "upload"; [k: string]: unknown };
  licence: string;
};

export const trackSrc = (t: MusicTrack) => (t.file.startsWith("/") ? t.file : `/${t.file}`);

/** Allowed music sources: the library or a user upload served by our API. */
export const MUSIC_SRC = /^(\/music\/tracks\/[a-z0-9-]+\.mp3|\/api\/music\/uploads\/[a-f0-9]{40}\.mp3)$/;
