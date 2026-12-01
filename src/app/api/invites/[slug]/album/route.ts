import { addPhoto, getAlbum, MAX_ALBUM_PHOTOS, MAX_PHOTO_BYTES, removePhoto, setHidden } from "@/lib/invites/album";
import { checkKey, getInvite } from "@/lib/invites/store";

/** Album photos. Guests see visible ones; the host (with the key) sees all. */
export async function GET(request: Request, ctx: RouteContext<"/api/invites/[slug]/album">) {
  const { slug } = await ctx.params;
  const invite = getInvite(slug);
  if (!invite) return Response.json({ error: "Not found" }, { status: 404 });
  const host = checkKey(invite, new URL(request.url).searchParams.get("key"));
  const photos = getAlbum(slug)
    .filter((p) => host || !p.hidden)
    .reverse();
  return Response.json({ photos, open: invite.albumOpen !== false }, { headers: { "Cache-Control": "no-store" } });
}

/** A guest adds a photo. */
export async function POST(request: Request, ctx: RouteContext<"/api/invites/[slug]/album">) {
  const { slug } = await ctx.params;
  const invite = getInvite(slug);
  if (!invite) return Response.json({ error: "Not found" }, { status: 404 });
  if (invite.albumOpen === false) return Response.json({ error: "The family has closed the album" }, { status: 409 });
  const form = await request.formData().catch(() => null);
  if (!form || form.get("website")) return Response.json({ error: "Invalid upload" }, { status: 400 });
  const file = form.get("file");
  if (!(file instanceof File)) return Response.json({ error: "Choose a photo" }, { status: 400 });
  if (file.size > MAX_PHOTO_BYTES) return Response.json({ error: "Photos up to 15 MB, please" }, { status: 413 });
  if (!/^image\/(jpeg|png|webp|heic|heif)$/.test(file.type)) return Response.json({ error: "Use a JPG, PNG or WebP photo" }, { status: 415 });
  if (getAlbum(slug).length >= MAX_ALBUM_PHOTOS) return Response.json({ error: "The album is full" }, { status: 409 });
  const by = String(form.get("by") ?? "").trim().slice(0, 60);
  const caption = String(form.get("caption") ?? "").trim().slice(0, 140);
  try {
    const photo = await addPhoto(slug, Buffer.from(await file.arrayBuffer()), by, caption);
    return Response.json(photo);
  } catch {
    return Response.json({ error: "We couldn't read that photo. Try a JPG." }, { status: 422 });
  }
}

/** Host: hide, show or delete a photo. */
export async function PATCH(request: Request, ctx: RouteContext<"/api/invites/[slug]/album">) {
  const { slug } = await ctx.params;
  const invite = getInvite(slug);
  const body = await request.json().catch(() => ({}));
  if (!checkKey(invite, body.key) || typeof body.id !== "string") return Response.json({ error: "Not found" }, { status: 404 });
  const ok = body.remove === true ? removePhoto(slug, body.id) : setHidden(slug, body.id, body.hidden === true);
  return ok ? Response.json({ ok: true }) : Response.json({ error: "Photo not found" }, { status: 404 });
}
