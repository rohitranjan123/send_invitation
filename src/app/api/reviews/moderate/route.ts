import { connection } from "next/server";
import { z } from "zod";
import { readReviews, setReviewStatus } from "@/lib/reviews/store";

// Local admin tool. Put this behind a login before going live.

export async function GET() {
  await connection();
  return Response.json(readReviews().sort((a, b) => b.createdAt - a.createdAt));
}

export async function POST(request: Request) {
  const parsed = z.object({ id: z.string(), status: z.enum(["approved", "rejected", "pending"]) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid request" }, { status: 400 });
  setReviewStatus(parsed.data.id, parsed.data.status);
  return Response.json({ ok: true });
}
