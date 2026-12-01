/**
 * Adds tracks you downloaded yourself (e.g. from Pixabay Music) to the library.
 *
 *   1. Put audio files in music-inbox/ (mp3, wav, m4a, ogg, flac).
 *   2. Add one row per file to music-inbox/tracks.csv:
 *        file,title,artist,source_url,licence,events,moods
 *      events and moods are separated by "|", e.g. wedding|reception
 *   3. npm run music:import
 *
 * Files without a row (or without a licence) are skipped, so nothing with an
 * unknown licence reaches the library. Processed files move to music-inbox/done/.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { decodeMono, encodeMp3, peaksOf } from "./ffmpeg.mjs";

const ROOT = path.resolve(import.meta.dirname, "../..");
const INBOX = path.join(ROOT, "music-inbox");
const CSV = path.join(INBOX, "tracks.csv");
const LIBRARY = path.join(ROOT, "public/music/library.json");

function parseCsv(text) {
  const rows = [];
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const cells = [];
    let cur = "";
    let q = false;
    for (const ch of line) {
      if (ch === '"') q = !q;
      else if (ch === "," && !q) {
        cells.push(cur.trim());
        cur = "";
      } else cur += ch;
    }
    cells.push(cur.trim());
    rows.push(cells);
  }
  const [head, ...body] = rows;
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h.trim(), r[i] ?? ""])));
}

const slug = (s) => s.toLowerCase().replace(/\.[a-z0-9]+$/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 70);

const rows = existsSync(CSV) ? parseCsv(readFileSync(CSV, "utf8")) : [];
const byFile = new Map(rows.map((r) => [r.file, r]));
const files = readdirSync(INBOX).filter((f) => /\.(mp3|wav|m4a|ogg|flac)$/i.test(f));
const library = existsSync(LIBRARY) ? JSON.parse(readFileSync(LIBRARY, "utf8")) : [];
mkdirSync(path.join(INBOX, "done"), { recursive: true });
mkdirSync(path.join(ROOT, "public/music/tracks"), { recursive: true });

let added = 0;
for (const f of files) {
  const row = byFile.get(f);
  if (!row || !row.licence || !row.source_url) {
    console.warn(`skipped ${f}: add a row with source_url and licence to music-inbox/tracks.csv`);
    continue;
  }
  const id = `import-${slug(f)}`;
  const file = `music/tracks/${id}.mp3`;
  const out = path.join(ROOT, "public", file);
  encodeMp3(path.join(INBOX, f), out);
  const samples = decodeMono(out);
  const entry = {
    id,
    style: "imported",
    title: row.title || f.replace(/\.[^.]+$/, ""),
    raga: null,
    bpm: null,
    tala: null,
    events: (row.events || "wedding").split("|").map((s) => s.trim()).filter(Boolean),
    moods: (row.moods || "").split("|").map((s) => s.trim()).filter(Boolean),
    instruments: [],
    artist: row.artist || null,
    file,
    duration: Math.round((samples.length / 8000) * 10) / 10,
    peaks: peaksOf(samples, 300),
    source: { type: "imported", url: row.source_url, artist: row.artist || null, originalFile: f },
    licence: row.licence,
  };
  const i = library.findIndex((t) => t.id === id);
  if (i >= 0) library[i] = entry;
  else library.push(entry);
  renameSync(path.join(INBOX, f), path.join(INBOX, "done", f));
  console.log(`added ${id} (${entry.duration}s, ${entry.licence})`);
  added++;
}
writeFileSync(LIBRARY, JSON.stringify(library));
console.log(`\n${added} imported, library now has ${library.length} tracks`);
