import { z } from "zod";
import { getRequests, REQUEST_STATUSES, updateRequest } from "@/lib/service/requests";

/** Made-for-you requests. Local tool: add a login before launch. */
export async function GET() {
  return Response.json(getRequests(), { headers: { "Cache-Control": "no-store" } });
}

const patchSchema = z.object({ id: z.string().max(20), status: z.enum(REQUEST_STATUSES).optional(), note: z.string().max(1000).optional() });

export async function PATCH(request: Request) {
  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid request" }, { status: 400 });
  const { id, ...patch } = parsed.data;
  const r = updateRequest(id, patch);
  return r ? Response.json(r) : Response.json({ error: "Not found" }, { status: 404 });
}
