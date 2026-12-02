import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

/** Social preview images (1200 x 630): shared pieces. */
export const OG_SIZE = { width: 1200, height: 630 };

/** A poster as a PNG data URL (the image renderer can't read WebP). */
export async function posterDataUrl(templateId: string, width = 420): Promise<string | null> {
  const file = path.join(/* turbopackIgnore: true */ process.cwd(), "public/thumbs", `${templateId}.webp`);
  if (!existsSync(file)) return null;
  const png = await sharp(readFileSync(file)).resize({ width }).png().toBuffer();
  return `data:image/png;base64,${png.toString("base64")}`;
}

export const OG_BG = "linear-gradient(135deg, #7a1230 0%, #3f0918 100%)";
