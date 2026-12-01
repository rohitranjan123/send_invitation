import { readFileSync } from "node:fs";
import path from "node:path";

/** The props of a vector-PDF job, for the print page the renderer opens. */
export async function GET(_req: Request, ctx: RouteContext<"/api/print/[id]">) {
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/.test(id)) return Response.json({ error: "Not found" }, { status: 404 });
  try {
    const body = readFileSync(path.join(/* turbopackIgnore: true */ process.cwd(), ".renders/print", `${id}.json`), "utf8");
    return new Response(body, { headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Not found" }, { status: 404 });
  }
}
