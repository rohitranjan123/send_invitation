import { createHash } from "node:crypto";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

const DIR = path.join(/* turbopackIgnore: true */ process.cwd(), "data/uploads/photos");
const MAX_BYTES = 12 * 1024 * 1024;

/**
 * Store a customer photo. Resized to at most 1600 px and stripped of
 * location and camera data. A cut-out (transparent background) stays PNG.
 */
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return Response.json({ error: "Choose a photo" }, { status: 400 });
  if (file.size > MAX_BYTES) return Response.json({ error: "Photos up to 12 MB, please" }, { status: 413 });
  if (!/^image\/(jpeg|png|webp|heic|heif)$/.test(file.type)) return Response.json({ error: "Use a JPG, PNG or WebP photo" }, { status: 415 });
  const cutout = form?.get("cutout") === "true";

  const input = Buffer.from(await file.arrayBuffer());
  let img = sharp(input, { failOn: "none" }).rotate().resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true });
  const out = cutout ? await img.png({ compressionLevel: 9 }).toBuffer() : await (img = img.flatten({ background: "#ffffff" })).webp({ quality: 86 }).toBuffer();
  const hash = createHash("sha1").update(out).digest("hex");
  const name = `${hash}${cutout ? "-cutout.png" : ".webp"}`;
  mkdirSync(DIR, { recursive: true });
  const target = path.join(DIR, name);
  if (!existsSync(target)) writeFileSync(target, out);
  return Response.json({ url: `/api/photos/${name}` });
}
