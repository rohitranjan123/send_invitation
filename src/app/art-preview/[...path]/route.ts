import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOT = path.join(/* turbopackIgnore: true */ process.cwd(), "public/art");
const cache = new Map<string, { body: Buffer; type: string }>();
/** Preview width for a 1080-wide canvas: sharp on a phone, poor for printing or re-selling. */
const WIDTH = 720;

/** Design art at preview quality (see src/proxy.ts). */
export async function GET(_req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  const { path: parts } = await ctx.params;
  const rel = parts.join("/");
  const file = path.join(ROOT, rel);
  if (!file.startsWith(ROOT + path.sep) || !existsSync(file) || !/\.(png|webp|jpe?g)$/i.test(file)) return new Response("Not found", { status: 404 });
  let hit = cache.get(rel);
  if (!hit) {
    const img = sharp(readFileSync(file)).resize({ width: WIDTH, withoutEnlargement: true });
    // Keep transparency (cut-outs) as PNG; everything else as a lighter WebP.
    const meta = await sharp(readFileSync(file)).metadata();
    hit = meta.hasAlpha ? { body: await img.png({ compressionLevel: 9, palette: true, quality: 80 }).toBuffer(), type: "image/png" } : { body: await img.webp({ quality: 70 }).toBuffer(), type: "image/webp" };
    cache.set(rel, hit);
  }
  return new Response(new Uint8Array(hit.body), { headers: { "Content-Type": hit.type, "Cache-Control": "public, max-age=86400" } });
}
