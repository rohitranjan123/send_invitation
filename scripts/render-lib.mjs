/**
 * Shared MP4 render logic for the worker and the CLI.
 */
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

export const ROOT = path.resolve(import.meta.dirname, "..");
const logLevel = process.env.REMOTION_LOG_LEVEL ?? "info";

/** Changes whenever a file under src/remotion changes. */
function sourceHash(dir) {
  const h = createHash("sha1");
  const walk = (d) => {
    for (const name of readdirSync(d).sort()) {
      const p = path.join(d, name);
      const st = statSync(p);
      if (st.isDirectory()) walk(p);
      else h.update(`${p}:${st.size}:${st.mtimeMs}`);
    }
  };
  walk(dir);
  return h.digest("hex").slice(0, 12);
}

/** Webpack bundle of src/remotion, rebuilt only when the sources change. */
export async function ensureBundle(onProgress = () => {}) {
  const dir = path.join(ROOT, ".remotion-cache", `bundle-${sourceHash(path.join(ROOT, "src/remotion"))}`);
  if (existsSync(path.join(dir, "index.html"))) return dir;
  onProgress({ stage: "bundling", progress: 0 });
  return bundle({
    entryPoint: path.join(ROOT, "src/remotion/index.ts"),
    outDir: dir,
    publicDir: path.join(ROOT, "public"),
    onProgress: (p) => onProgress({ stage: "bundling", progress: p / 100 }),
  });
}

/**
 * Render one invitation.
 * @param {object} inputProps  { template, values }
 * @param {string} outPath     where to write the MP4
 * @param {(u: {stage: string, progress: number}) => void} onProgress
 */
export async function renderInvitation(inputProps, outPath, onProgress, opts = {}) {
  const preview = opts.quality === "preview";
  const serveUrl = await ensureBundle(onProgress);

  // First run only: Remotion fetches Chrome Headless Shell (~90 MB) into node_modules.
  const onBrowserDownload = () => {
    onProgress({ stage: "downloading-browser", progress: 0 });
    return {
      onProgress: ({ percent }) => onProgress({ stage: "downloading-browser", progress: percent }),
      version: null,
    };
  };

  onProgress({ stage: "preparing", progress: 0 });
  const composition = await selectComposition({ serveUrl, id: "Invitation", inputProps, onBrowserDownload, logLevel });

  await renderMedia({
    composition,
    serveUrl,
    codec: "h264",
    // Free previews: 540p and heavier compression (poor material for AI clean-up); paid: full HD.
    crf: preview ? 30 : 20,
    ...(preview ? { scale: 0.5 } : {}),
    pixelFormat: "yuv420p",
    outputLocation: outPath,
    inputProps,
    onBrowserDownload,
    logLevel,
    onProgress: ({ progress }) => onProgress({ stage: "rendering", progress: progress * 0.92 }),
  });

  // A lighter copy that fits WhatsApp's limits and loads fast on phones (paid files; a preview is already small)
  if (preview) {
    const { copyFileSync } = await import("node:fs");
    copyFileSync(outPath, outPath.replace(/\.mp4$/, "-whatsapp.mp4"));
    onProgress({ stage: "done", progress: 1 });
    return;
  }
  onProgress({ stage: "compressing", progress: 0.95 });
  const { ffmpeg } = await import("./music/ffmpeg.mjs");
  ffmpeg([
    "-i", outPath,
    "-vf", "scale=720:1280",
    "-c:v", "libx264", "-preset", "veryfast", "-crf", "28", "-maxrate", "2500k", "-bufsize", "5000k", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "96k",
    "-movflags", "+faststart",
    outPath.replace(/\.mp4$/, "-whatsapp.mp4"),
  ]);

  onProgress({ stage: "done", progress: 1 });
}

/**
 * Render an invite as a PDF: one page per slide, each a print-quality JPEG
 * of the moment the slide is fully drawn.
 */
export async function renderPdf(inputProps, outPath, onProgress, opts = {}) {
  const preview = opts.quality === "preview";
  const { renderStill } = await import("@remotion/renderer");
  const { PDFDocument } = await import("pdf-lib");
  const { readFileSync, unlinkSync, writeFileSync } = await import("node:fs");
  const serveUrl = await ensureBundle(onProgress);
  const slides = inputProps.project.slides;
  const pdf = await PDFDocument.create();
  pdf.setTitle("Invitation");
  pdf.setCreator("Invite Studio");

  for (let i = 0; i < slides.length; i++) {
    onProgress({ stage: "rendering", progress: i / slides.length });
    const props = { ...inputProps, music: null, project: { ...inputProps.project, slides: [slides[i]] } };
    const composition = await selectComposition({ serveUrl, id: "Invitation", inputProps: props, logLevel });
    const still = `${outPath}.${i}.jpg`;
    await renderStill({
      composition,
      serveUrl,
      inputProps: props,
      output: still,
      frame: Math.round(composition.durationInFrames * 0.82),
      imageFormat: "jpeg",
      // Paid: print quality. Free preview: screen quality only.
      jpegQuality: preview ? 70 : 92,
      scale: preview ? 0.75 : 1.5,
      logLevel,
    });
    const img = await pdf.embedJpg(readFileSync(still));
        // Same page size as the print-ready PDF: 192 canvas px per inch (960 x 1344 -> 5 x 7 in).
    const w = (composition.width / 192) * 72;
    const h = (composition.height / 192) * 72;
    const page = pdf.addPage([w, h]);
    page.drawImage(img, { x: 0, y: 0, width: w, height: h });
    unlinkSync(still);
  }
  writeFileSync(outPath, await pdf.save());
  onProgress({ stage: "done", progress: 1 });
}

/**
 * Print-ready PDF: the app's /print page lays out every slide as real DOM,
 * and headless Chrome prints it. Text stays selectable, shapes stay vector,
 * and Chrome embeds the fonts (including Indic scripts).
 */
export async function renderVectorPdf(inputProps, outPath, onProgress) {
  const { mkdirSync, writeFileSync, unlinkSync, readdirSync } = await import("node:fs");
  const puppeteer = (await import("puppeteer-core")).default;
  const id = path.basename(outPath, ".pdf");
  const printDir = path.join(ROOT, ".renders/print");
  mkdirSync(printDir, { recursive: true });
  const propsFile = path.join(printDir, `${id}.json`);
  writeFileSync(propsFile, JSON.stringify({ ...inputProps, music: null }));

  // The Chrome Headless Shell Remotion already downloaded
  const { statSync } = await import("node:fs");
  const binName = process.platform === "win32" ? "chrome-headless-shell.exe" : "chrome-headless-shell";
  const find = (dir, depth) => {
    for (const name of readdirSync(dir)) {
      const p = path.join(dir, name);
      const st = statSync(p);
      if (st.isFile() && name === binName) return p;
      if (st.isDirectory() && depth > 0) {
        const hit = find(p, depth - 1);
        if (hit) return hit;
      }
    }
    return null;
  };
  const executablePath = find(path.join(ROOT, "node_modules/.remotion/chrome-headless-shell"), 4);
  if (!executablePath) throw new Error("Chrome Headless Shell not found; export a video once so Remotion downloads it.");

  onProgress({ stage: "preparing", progress: 0 });
  const browser = await puppeteer.launch({ executablePath, headless: "shell", args: ["--no-sandbox"] });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: inputProps.template.width, height: inputProps.template.height });
    // Full-quality art for paid print files (browsers get preview quality; see src/proxy.ts).
    if (process.env.RENDER_KEY) await page.setExtraHTTPHeaders({ "x-render-key": process.env.RENDER_KEY });
    const appUrl = process.env.APP_URL ?? "http://localhost:3000";
    onProgress({ stage: "rendering", progress: 0.2 });
    await page.goto(`${appUrl}/print/${id}`, { waitUntil: "networkidle0", timeout: 120000 });
    await page.waitForFunction("window.__printReady === true", { timeout: 120000 });
    onProgress({ stage: "rendering", progress: 0.7 });
    await page.pdf({ path: outPath, preferCSSPageSize: true, printBackground: true, scale: 0.5 });
  } finally {
    await browser.close();
    unlinkSync(propsFile);
  }
  onProgress({ stage: "done", progress: 1 });
}

/**
 * A catalogue poster: one still of the design (video: the first slide given,
 * PDF: the cover), 600 px wide, as WebP for the templates page.
 */
export async function renderPoster(inputProps, outPath, onProgress) {
  const { renderStill } = await import("@remotion/renderer");
  const { default: sharp } = await import("sharp");
  const { mkdirSync, unlinkSync } = await import("node:fs");
  const serveUrl = await ensureBundle(onProgress);
  onProgress({ stage: "rendering", progress: 0.2 });
  const props = { ...inputProps, music: null, watermark: false };
  const composition = await selectComposition({ serveUrl, id: "Invitation", inputProps: props, logLevel });
  const tmp = `${outPath}.tmp.jpg`;
  mkdirSync(path.dirname(outPath), { recursive: true });
  await renderStill({ composition, serveUrl, inputProps: props, output: tmp, frame: Math.round(composition.durationInFrames * 0.82), imageFormat: "jpeg", jpegQuality: 90, logLevel });
  await sharp(tmp).resize({ width: 600 }).webp({ quality: 82 }).toFile(outPath);
  unlinkSync(tmp);
  onProgress({ stage: "done", progress: 1 });
}
