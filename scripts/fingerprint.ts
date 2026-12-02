/**
 * Find which order a leaked video or image came from.
 *
 *   npm run fingerprint -- path/to/file.mp4        (or .png / .jpg / .webp)
 *   npm run fingerprint -- file.mp4 --id <orderId> (check one order)
 *
 * Every paid file carries an invisible pattern unique to its order
 * (src/remotion/fp-pattern.ts). This measures the faint light/dark squares
 * in the file and compares them with every paid order's pattern. A score
 * above 5 is a clear match; unrelated orders score around -3 to 3.
 */
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import sharp from "sharp";
import { FP_COLS, FP_ROWS, fingerprintPattern } from "../src/remotion/fp-pattern";
import { ffmpeg } from "./music/ffmpeg.mjs";

const W = FP_COLS * 10;
const H = FP_ROWS * 10;

async function framesOf(file: string): Promise<Buffer[]> {
  if (/\.(mp4|mov|webm|mkv)$/i.test(file)) {
    // Up to 12 frames, one a second (Remotion's ffmpeg writes images, not raw pixels).
    const dir = mkdtempSync(path.join(tmpdir(), "fp-"));
    try {
      ffmpeg(["-i", file, "-r", "1", "-frames:v", "12", path.join(dir, "f%02d.png")]);
      const files = readdirSync(dir).filter((f) => f.endsWith(".png")).sort();
      return Promise.all(files.map((f) => sharp(path.join(dir, f)).resize(W, H, { fit: "fill" }).grayscale().raw().toBuffer()));
    } finally {
      setTimeout(() => rmSync(dir, { recursive: true, force: true }), 2000);
    }
  }
  return [await sharp(readFileSync(file)).resize(W, H, { fit: "fill" }).grayscale().raw().toBuffer()];
}

/** Each cell's brightness minus its neighbours' (removes the picture, keeps the faint pattern). */
function residual(frames: Buffer[]): Float64Array {
  const sum = new Float64Array(FP_COLS * FP_ROWS);
  for (const f of frames) {
    const cell = new Float64Array(FP_COLS * FP_ROWS);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) cell[Math.floor(y / 10) * FP_COLS + Math.floor(x / 10)] += f[y * W + x] / 100;
    for (let r = 0; r < FP_ROWS; r++)
      for (let c = 0; c < FP_COLS; c++) {
        let n = 0;
        let s = 0;
        for (let dr = -1; dr <= 1; dr++)
          for (let dc = -1; dc <= 1; dc++) {
            if (!dr && !dc) continue;
            const rr = r + dr;
            const cc = c + dc;
            if (rr < 0 || cc < 0 || rr >= FP_ROWS || cc >= FP_COLS) continue;
            s += cell[rr * FP_COLS + cc];
            n++;
          }
        sum[r * FP_COLS + c] += cell[r * FP_COLS + c] - s / n;
      }
  }
  return sum;
}

export function score(res: Float64Array, id: string) {
  const p = fingerprintPattern(id);
  let dot = 0;
  let energy = 0;
  for (let i = 0; i < res.length; i++) {
    dot += p[i] * res[i];
    energy += res[i] * res[i];
  }
  return dot / Math.sqrt(energy || 1);
}

async function main() {
  const file = process.argv[2];
  if (!file || !existsSync(file)) throw new Error("Usage: npm run fingerprint -- <video or image> [--id <orderId>]");
  const only = process.argv.includes("--id") ? process.argv[process.argv.indexOf("--id") + 1] : null;
  const ordersFile = path.resolve("data/orders.json");
  const ids = only ? [only] : existsSync(ordersFile) ? Object.values(JSON.parse(readFileSync(ordersFile, "utf8")) as Record<string, { id: string; status: string }>).filter((o) => o.status === "paid").map((o) => o.id) : [];
  if (!ids.length) throw new Error("No paid orders to compare with");
  const res = residual(await framesOf(file));
  const ranked = ids.map((id) => ({ id, score: score(res, id) })).sort((a, b) => b.score - a.score);
  for (const r of ranked.slice(0, 5)) console.log(`${r.score.toFixed(1).padStart(6)}  ${r.id}${r.score > 5 ? "  ← match" : ""}`);
  const best = ranked[0];
  console.log(best.score > 5 ? `\nThis file came from order ${best.id}.` : best.score > 4 ? `\nLikely order ${best.id}, but the file is heavily altered.` : "\nNo clear match: not one of our paid files, or too heavily altered.");
}

if (process.argv[1]?.endsWith("fingerprint.ts")) main().catch((e) => {
  console.error(e.message ?? e);
  process.exit(1);
});
