/**
 * Render worker: picks export jobs from .renders/queue, one at a time, and
 * writes progress to .renders/status/<id>.json for the web app to read.
 *
 *   npm run worker      (also started by `npm run dev`)
 *
 * It runs outside the Next.js server on purpose: rendering pins the CPU, and
 * headless Chrome won't start as a child of the Next.js dev server on macOS.
 * Later this is the piece that moves to a queue (e.g. BullMQ) and a VPS.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { runAutomation } from "./automation.mjs";
import { renderInvitation, renderPdf, renderPoster, renderVectorPdf, ROOT } from "./render-lib.mjs";

const DIR = path.join(ROOT, ".renders");
const QUEUE = path.join(DIR, "queue");
const STATUS = path.join(DIR, "status");
const HEARTBEAT = path.join(DIR, "worker.json");
for (const d of [DIR, QUEUE, STATUS]) mkdirSync(d, { recursive: true });

const writeStatus = (id, data) => {
  const file = path.join(STATUS, `${id}.json`);
  writeFileSync(`${file}.tmp`, JSON.stringify({ id, updatedAt: Date.now(), ...data }));
  renameSync(`${file}.tmp`, file); // atomic, so readers never see half a file
};

const beat = () => writeFileSync(HEARTBEAT, JSON.stringify({ pid: process.pid, updatedAt: Date.now() }));
beat();
setInterval(beat, 2000).unref();

function nextJob() {
  const files = readdirSync(QUEUE).filter((f) => f.endsWith(".json"));
  files.sort((a, b) => statSync(path.join(QUEUE, a)).mtimeMs - statSync(path.join(QUEUE, b)).mtimeMs);
  return files[0];
}

async function loop() {
  for (;;) {
    const file = nextJob();
    if (!file) {
      await new Promise((r) => setTimeout(r, 700));
      continue;
    }
    const id = path.basename(file, ".json");
    const jobPath = path.join(QUEUE, file);
    const { props, format = "mp4", opts = {} } = JSON.parse(readFileSync(jobPath, "utf8"));
    unlinkSync(jobPath);
    // Report straight away, so the job is never invisible between queue and first progress
    writeStatus(id, { stage: "preparing", progress: 0, templateId: props.template.id, format });

    // Posters (catalogue images) go straight to public/thumbs; exports stay in .renders.
    const outPath = format === "poster" ? path.join(ROOT, "public/thumbs", `${props.template.id}.webp`) : path.join(DIR, `${id}.${format === "mp4" ? "mp4" : "pdf"}`);
    const render = format === "poster" ? renderPoster : format === "pdf" ? renderPdf : format === "pdf-vector" ? renderVectorPdf : renderInvitation;
    console.log(`[worker] rendering ${id}`);
    let last = 0;
    try {
      await render(props, outPath, (u) => {
        // Throttle disk writes to a few per second.
        const now = Date.now();
        if (u.stage === "rendering" && now - last < 300) return;
        last = now;
        writeStatus(id, { stage: u.stage, progress: u.progress, templateId: props.template.id, format });
      }, opts);
      console.log(`[worker] done ${id}`);
    } catch (err) {
      console.error(`[worker] failed ${id}`, err);
      writeStatus(id, { stage: "error", progress: 0, error: String(err?.message ?? err), templateId: props.template.id });
    }
  }
}

process.on("SIGINT", () => {
  if (existsSync(HEARTBEAT)) unlinkSync(HEARTBEAT);
  process.exit(0);
});
// Reminder messages: schedule and send every minute, alongside renders
const automate = () => runAutomation().catch((e) => console.error("[automation]", e));
automate();
setInterval(automate, 60_000).unref();

console.log("[worker] waiting for export jobs");
loop();
