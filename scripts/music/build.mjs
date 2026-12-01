/**
 * Renders the original music library.
 *
 *   npm run music:build           (about a minute)
 *   node scripts/music/build.mjs --if-missing
 *
 * Output: public/music/tracks/<id>.mp3 and public/music/library.json.
 * Imported tracks (scripts/music/import.mjs) are kept when rebuilding.
 */
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { renderTrack, STYLE_COUNTS } from "./compose.mjs";
import { decodeMono, encodeMp3, peaksOf } from "./ffmpeg.mjs";
import { toWav } from "./synth.mjs";

const ROOT = path.resolve(import.meta.dirname, "../..");
const OUT = path.join(ROOT, "public/music");
const LIBRARY = path.join(OUT, "library.json");

if (process.argv.includes("--if-missing") && existsSync(path.join(OUT, "tracks/shehnai-1.mp3"))) process.exit(0);

mkdirSync(path.join(OUT, "tracks"), { recursive: true });
const tmp = mkdtempSync(path.join(os.tmpdir(), "music-"));
const previous = existsSync(LIBRARY) ? JSON.parse(readFileSync(LIBRARY, "utf8")) : [];
const imported = previous.filter((t) => t.source.type !== "generated");

const tracks = [];
const started = Date.now();
for (const [style, count] of Object.entries(STYLE_COUNTS)) {
  for (let i = 0; i < count; i++) {
    const id = `${style}-${i + 1}`;
    const { mix, meta } = renderTrack(style, i);
    const wav = path.join(tmp, `${id}.wav`);
    writeFileSync(wav, toWav(mix));
    const file = `music/tracks/${id}.mp3`;
    encodeMp3(wav, path.join(ROOT, "public", file));
    const duration = Math.round((mix.length / 44100) * 10) / 10;
    tracks.push({
      id,
      ...meta,
      file,
      duration,
      peaks: peaksOf(decodeMono(path.join(ROOT, "public", file)), 300),
      source: { type: "generated", generator: "scripts/music", seed: `${style}-${i}` },
      licence: "Owned: composed and synthesised in-house by code in this repository",
    });
    process.stdout.write(`${id.padEnd(12)} ${meta.title} (${duration}s)\n`);
  }
}
rmSync(tmp, { recursive: true, force: true });
writeFileSync(LIBRARY, JSON.stringify([...tracks, ...imported]));
console.log(`\n${tracks.length} generated + ${imported.length} imported tracks in ${((Date.now() - started) / 1000).toFixed(0)}s`);
