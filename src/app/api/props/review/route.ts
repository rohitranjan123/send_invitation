import { connection } from "next/server";
import { z } from "zod";
import { readManifest, readReview, updateReview } from "@/lib/props/server";

/** All review decisions, keyed by prop id. */
export async function GET() {
  await connection(); // always read the latest file, never prerender
  return Response.json(readReview(), { headers: { "Cache-Control": "no-store" } });
}

const bodySchema = z.object({
  ids: z.array(z.string()).min(1).max(5000),
  status: z.enum(["approved", "rejected"]).nullable(),
});

/** Approve, reject or clear one or more props. */
export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid request" }, { status: 400 });
  const { byId } = readManifest();
  const ids = parsed.data.ids.filter((id) => byId.has(id));
  return Response.json(updateReview(ids, parsed.data.status));
}
