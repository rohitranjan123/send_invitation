/** Remotion ships an ffmpeg build; use it so nobody has to install one. */
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "../..");

function findBinary() {
  const dir = path.join(ROOT, "node_modules/@remotion", `compositor-${process.platform}-${process.arch === "arm64" ? "arm64" : "x64"}`);
  const bin = path.join(dir, process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg");
  if (existsSync(bin)) return { bin, dir };
  return { bin: "ffmpeg", dir: null }; // fall back to a system ffmpeg
}

export function ffmpeg(args) {
  const { bin, dir } = findBinary();
  const env = { ...process.env };
  if (dir) {
    env.DYLD_LIBRARY_PATH = dir;
    env.LD_LIBRARY_PATH = dir;
  }
  return execFileSync(bin, ["-hide_banner", "-loglevel", "error", "-y", ...args], { env, maxBuffer: 1 << 30 });
}

/** Normalise loudness to streaming level and encode a 192 kbps MP3. */
export function encodeMp3(input, output, { trimSilence = false } = {}) {
  const filters = [];
  if (trimSilence) filters.push("silenceremove=start_periods=1:start_threshold=-50dB");
  filters.push("loudnorm=I=-16:TP=-1.5:LRA=11");
  ffmpeg(["-i", input, "-af", filters.join(","), "-ar", "44100", "-ac", "2", "-c:a", "libmp3lame", "-b:a", "192k", output]);
}

/** Decode any audio file to mono 8 kHz float samples (for waveform peaks). */
export function decodeMono(input) {
  const wav = ffmpeg(["-i", input, "-ac", "1", "-ar", "8000", "-c:a", "pcm_s16le", "-f", "wav", "-"]);
  // Skip the WAV header: find the "data" chunk
  let off = 12;
  while (off < wav.length - 8 && wav.toString("ascii", off, off + 4) !== "data") off += 8 + wav.readUInt32LE(off + 4);
  const start = off + 8;
  const count = Math.floor((wav.length - start) / 2);
  const out = new Float32Array(count);
  for (let i = 0; i < count; i++) out[i] = wav.readInt16LE(start + i * 2) / 32768;
  return out;
}

export function peaksOf(samples, buckets = 600) {
  const size = Math.max(1, Math.floor(samples.length / buckets));
  const out = [];
  let max = 0;
  for (let b = 0; b < buckets; b++) {
    let m = 0;
    for (let i = b * size; i < Math.min(samples.length, (b + 1) * size); i++) m = Math.max(m, Math.abs(samples[i]));
    out.push(m);
    max = Math.max(max, m);
  }
  return out.map((v) => Math.round((v / (max || 1)) * 100) / 100);
}
