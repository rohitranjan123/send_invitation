import { readFileSync } from "node:fs";
import { inboxFile } from "@/lib/vectorize/inbox";
import { DEFAULT_OPTIONS, guessRole, vectorizeImage, type VectorizeOptions } from "@/lib/vectorize/pipeline";

const MAX_BYTES = 20 * 1024 * 1024;

/**
 * Convert an image to a recolourable SVG. Send a file, or `inbox` (a path in
 * art-inbox/), plus optional settings. Local tool: add a login before launch.
 */
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  if (!form) return Response.json({ error: "Invalid request" }, { status: 400 });
  let input: Buffer | null = null;
  const file = form.get("file");
  if (file instanceof File) {
    if (file.size > MAX_BYTES) return Response.json({ error: "Images up to 20 MB" }, { status: 413 });
    input = Buffer.from(await file.arrayBuffer());
  } else if (typeof form.get("inbox") === "string") {
    const full = inboxFile(String(form.get("inbox")));
    if (full) input = readFileSync(full);
  }
  if (!input) return Response.json({ error: "Choose an image" }, { status: 400 });

  const num = (k: string, lo: number, hi: number, d: number) => {
    const v = Number(form.get(k));
    return Number.isFinite(v) && form.get(k) !== null ? Math.min(hi, Math.max(lo, v)) : d;
  };
  const palette = String(form.get("palette") ?? "")
    .split(",")
    .map((s) => s.trim().toUpperCase())
    .filter((s) => /^#[0-9A-F]{6}$/.test(s));
  const opts: VectorizeOptions = {
    colors: num("colors", 2, 16, DEFAULT_OPTIONS.colors),
    speckle: num("speckle", 1, 64, DEFAULT_OPTIONS.speckle),
    corners: num("corners", 0, 180, DEFAULT_OPTIONS.corners),
    maxSize: num("maxSize", 256, 2048, DEFAULT_OPTIONS.maxSize),
    removeBackground: form.get("removeBackground") !== "false",
    clearHoles: form.get("clearHoles") !== "false",
    palette: palette.length ? palette : undefined,
  };
  try {
    const started = Date.now();
    const r = await vectorizeImage(input, opts);
    return Response.json({ ...r, roles: Object.fromEntries(r.colors.map((c) => [c.hex, guessRole(c.hex)])), ms: Date.now() - started });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Couldn't convert that image" }, { status: 422 });
  }
}
