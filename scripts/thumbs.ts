/**
 * Poster images for the templates page: one still per design, so the
 * catalogue shows hundreds of designs without running the video player on
 * each card. Needs the dev server (npm run dev); re-run after adding or
 * changing a template.
 *
 *   npm run thumbs            (only missing or outdated posters)
 *   npm run thumbs -- --all   (every poster)
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";
import sharp from "sharp";
import { listTemplates } from "../src/lib/templates/registry";
const TEMPLATES = listTemplates();

const ROOT = path.resolve(__dirname, "..");
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const CHROME = process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const OUT = path.join(ROOT, "public/thumbs");
const INDEX = path.join(OUT, "index.json");

async function main() {
  mkdirSync(OUT, { recursive: true });
  const all = process.argv.includes("--all");
  const index: Record<string, string> = existsSync(INDEX) ? JSON.parse(readFileSync(INDEX, "utf8")) : {};
  const browser = await chromium.launch({ executablePath: CHROME });
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  for (const t of TEMPLATES) {
    const hash = createHash("sha1").update(JSON.stringify(t)).digest("hex").slice(0, 10);
    const file = path.join(OUT, `${t.id}.webp`);
    if (!all && index[t.id] === hash && existsSync(file)) continue;
    await page.setViewportSize({ width: Math.round(t.width / 2), height: Math.round(t.height / 2) });
    await page.goto(`${BASE}/dev/poster/${t.id}`);
    await page.locator("#poster canvas, #poster div div").first().waitFor();
    await page.waitForTimeout(2500); // fonts and art
    const png = await page.locator("#poster").screenshot();
    await sharp(png).webp({ quality: 82 }).toFile(file);
    index[t.id] = hash;
    console.log(`poster ${t.id}`);
  }
  await browser.close();
  writeFileSync(INDEX, JSON.stringify(index, null, 1));
  console.log(`${TEMPLATES.length} designs, posters in public/thumbs`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
