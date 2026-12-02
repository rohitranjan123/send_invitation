import { z } from "zod";
import { readJson, writeJson } from "@/lib/growth/store";
import { currentUser } from "@/server/session";
import { lineSchema } from "./shared";

/** A signed-in customer's cart, so it follows them across phones and laptops. */
export async function GET() {
  const user = await currentUser();
  if (!user) return Response.json({ lines: [] });
  return Response.json({ lines: readJson<Record<string, unknown[]>>("carts.json", {})[user.id] ?? [] }, { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(request: Request) {
  const user = await currentUser();
  if (!user) return Response.json({ ok: false });
  const parsed = z.object({ lines: z.array(lineSchema.extend({ name: z.string().max(60).optional() })).max(20) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid request" }, { status: 400 });
  const all = readJson<Record<string, unknown[]>>("carts.json", {});
  all[user.id] = parsed.data.lines;
  writeJson("carts.json", all);
  return Response.json({ ok: true });
}
