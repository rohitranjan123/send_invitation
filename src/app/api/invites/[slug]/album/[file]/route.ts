import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { getAlbum, photoDir } from "@/lib/invites/album";
import { checkKey, getInvite } from "@/lib/invites/store";

/** Serve an album photo ("<id>.webp" full size, "<id>-t.webp" thumbnail). Hidden photos only for the host. */
export async function GET(request: Request, ctx: RouteContext<"/api/invites/[slug]/album/[file]">) {
  const { slug, file } = await ctx.params;
  const m = /^([A-Za-z0-9_-]{12})(-t)?\.webp$/.exec(file);
  if (!m) return new Response("Not found", { status: 404 });
  const photo = getAlbum(slug).find((p) => p.id === m[1]);
  if (!photo) return new Response("Not found", { status: 404 });
  if (photo.hidden && !checkKey(getInvite(slug), new URL(request.url).searchParams.get("key"))) return new Response("Not found", { status: 404 });
  const f = path.join(photoDir(slug), file);
  if (!existsSync(f)) return new Response("Not found", { status: 404 });
  const download = new URL(request.url).searchParams.has("download");
  return new Response(readFileSync(f), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": photo.hidden ? "no-store" : "public, max-age=86400",
      ...(download ? { "Content-Disposition": `attachment; filename="${slug}-${photo.id}.webp"` } : {}),
    },
  });
}
