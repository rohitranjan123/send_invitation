import { z } from "zod";
import { currentUser, signOut } from "@/server/session";
import { publicUser, updateUser } from "@/lib/auth/store";
import { isAdmin } from "@/lib/admin/auth";

/** Who is signed in (null if nobody), with their saved photos. */
export async function GET() {
  const user = await currentUser();
  return Response.json({ user: user ? { ...publicUser(user), photos: user.photos, admin: isAdmin(user) } : null }, { headers: { "Cache-Control": "no-store" } });
}

const patchSchema = z.object({
  name: z.string().trim().max(60).optional(),
  photos: z
    .array(z.object({ src: z.string().regex(/^\/api\/photos\/[a-f0-9]{40}(-cutout\.png|\.webp)$/), original: z.string().regex(/^\/api\/photos\/[a-f0-9]{40}\.webp$/).optional(), aspect: z.number().positive().max(20), cutout: z.boolean(), at: z.number() }))
    .max(200)
    .optional(),
});

/** Update the name, or sync "My photos" to the account. */
export async function PATCH(request: Request) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Sign in first" }, { status: 401 });
  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid request" }, { status: 400 });
  const u = updateUser(user.id, parsed.data);
  return Response.json({ user: u ? { ...publicUser(u), photos: u.photos } : null });
}

/** Sign out. */
export async function DELETE() {
  await signOut();
  return Response.json({ ok: true });
}
