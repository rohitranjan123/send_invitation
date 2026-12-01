import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const DIR = path.join(/* turbopackIgnore: true */ process.cwd(), "data/uploads/photos");

/** Serve an uploaded photo. */
export async function GET(_req: Request, ctx: RouteContext<"/api/photos/[name]">) {
  const { name } = await ctx.params;
  if (!/^[a-f0-9]{40}(-cutout\.png|\.webp)$/.test(name)) return new Response("Not found", { status: 404 });
  const file = path.join(DIR, name);
  if (!existsSync(file)) return new Response("Not found", { status: 404 });
  return new Response(readFileSync(file), {
    headers: { "Content-Type": name.endsWith(".png") ? "image/png" : "image/webp", "Cache-Control": "public, max-age=31536000, immutable" },
  });
}
