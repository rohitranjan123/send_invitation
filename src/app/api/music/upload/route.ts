import { createHash } from "node:crypto";
import { existsSync, mkdirSync, unlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { analyse, toMp3 } from "@/lib/music/ffmpeg";
import type { MusicTrack } from "@/lib/music/types";

const MAX_BYTES = 25 * 1024 * 1024;
const UPLOAD_DIR = path.join(/* turbopackIgnore: true */ process.cwd(), "data/uploads/music");

/**
 * A customer's own song. They must confirm they have the rights to use it;
 * the file is converted to MP3 and served back from /api/music/uploads.
 */
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return Response.json({ error: "Choose an audio file" }, { status: 400 });
  if (form?.get("rightsConfirmed") !== "true") {
    return Response.json({ error: "Please confirm you have the rights to use this song" }, { status: 400 });
  }
  if (file.size > MAX_BYTES) return Response.json({ error: "Files up to 25 MB, please" }, { status: 413 });
  if (!/^audio\//.test(file.type) && !/\.(mp3|m4a|wav|ogg|aac|flac)$/i.test(file.name)) {
    return Response.json({ error: "That doesn't look like an audio file" }, { status: 415 });
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const hash = createHash("sha1").update(bytes).digest("hex");
  mkdirSync(UPLOAD_DIR, { recursive: true });
  const out = path.join(UPLOAD_DIR, `${hash}.mp3`);
  if (!existsSync(out)) {
    const tmp = path.join(os.tmpdir(), `upload-${hash}`);
    writeFileSync(tmp, bytes);
    try {
      await toMp3(tmp, out);
    } catch {
      return Response.json({ error: "Couldn't read that audio file" }, { status: 422 });
    } finally {
      unlinkSync(tmp);
    }
  }
  const { duration, peaks } = await analyse(out);
  const track: MusicTrack = {
    id: `upload-${hash.slice(0, 12)}`,
    style: "upload",
    title: file.name.replace(/\.[^.]+$/, "").slice(0, 60),
    raga: null,
    bpm: null,
    tala: null,
    events: [],
    moods: [],
    instruments: [],
    file: `/api/music/uploads/${hash}.mp3`,
    duration,
    peaks,
    source: { type: "upload" },
    licence: "Uploaded by the customer, who confirmed they hold the rights",
  };
  return Response.json(track);
}
