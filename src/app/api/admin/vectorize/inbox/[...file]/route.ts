import { readFileSync } from "node:fs";
import { inboxFile } from "@/lib/vectorize/inbox";

/** Serve one inbox image to the converter page. */
export async function GET(_req: Request, ctx: RouteContext<"/api/admin/vectorize/inbox/[...file]">) {
  const { file } = await ctx.params;
  const full = inboxFile(file.map(decodeURIComponent).join("/"));
  if (!full) return new Response("Not found", { status: 404 });
  const type = full.endsWith(".png") ? "image/png" : full.endsWith(".webp") ? "image/webp" : "image/jpeg";
  return new Response(readFileSync(full), { headers: { "Content-Type": type, "Cache-Control": "no-store" } });
}
