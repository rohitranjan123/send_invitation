import { statsFor } from "@/lib/catalog/stats";
import { currentUser } from "@/server/session";

/** Likes and shares for some designs, and whether this visitor liked them. */
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const ids = (q.get("ids") ?? "").split(",").filter(Boolean).slice(0, 60);
  const user = await currentUser();
  const anon = q.get("anonId");
  const who = user ? `u:${user.id}` : anon && /^[0-9a-f-]{36}$/.test(anon) ? `a:${anon}` : null;
  return Response.json(statsFor(ids, who), { headers: { "Cache-Control": "no-store" } });
}
