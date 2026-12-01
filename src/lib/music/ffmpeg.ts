import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);

/** Remotion's bundled ffmpeg (no system install needed), else a system one. */
function binary() {
  const dir = path.join(/* turbopackIgnore: true */ process.cwd(), "node_modules/@remotion", `compositor-${process.platform}-${process.arch === "arm64" ? "arm64" : "x64"}`);
  const bin = path.join(dir, process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg");
  return existsSync(bin) ? { bin, dir } : { bin: "ffmpeg", dir: null };
}

export async function ffmpeg(args: string[]) {
  const { bin, dir } = binary();
  const env = { ...process.env, ...(dir ? { DYLD_LIBRARY_PATH: dir, LD_LIBRARY_PATH: dir } : {}) };
  const { stdout } = await run(bin, ["-hide_banner", "-loglevel", "error", "-y", ...args], {
    env,
    encoding: "buffer",
    maxBuffer: 1 << 30,
  });
  return stdout as Buffer;
}

/** Loudness-normalised 192 kbps MP3, capped at 10 minutes. */
export async function toMp3(input: string, output: string) {
  await ffmpeg(["-i", input, "-t", "600", "-vn", "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-ar", "44100", "-ac", "2", "-c:a", "libmp3lame", "-b:a", "192k", output]);
}

/** Duration and a 300-point loudness envelope of an audio file. */
export async function analyse(file: string) {
  const wav = await ffmpeg(["-i", file, "-ac", "1", "-ar", "8000", "-c:a", "pcm_s16le", "-f", "wav", "-"]);
  let off = 12;
  while (off < wav.length - 8 && wav.toString("ascii", off, off + 4) !== "data") off += 8 + wav.readUInt32LE(off + 4);
  const start = off + 8;
  const count = Math.floor((wav.length - start) / 2);
  const buckets = 300;
  const size = Math.max(1, Math.floor(count / buckets));
  const peaks: number[] = [];
  let max = 0;
  for (let b = 0; b < buckets; b++) {
    let m = 0;
    for (let i = b * size; i < Math.min(count, (b + 1) * size); i++) m = Math.max(m, Math.abs(wav.readInt16LE(start + i * 2)));
    peaks.push(m);
    max = Math.max(max, m);
  }
  return {
    duration: Math.round((count / 8000) * 10) / 10,
    peaks: peaks.map((p) => Math.round((p / (max || 1)) * 100) / 100),
  };
}
