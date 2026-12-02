import { z } from "zod";
import { WELCOME } from "@/lib/commerce/config";
import { isFirstOrder } from "@/lib/commerce/orders";
import { welcomeWindow } from "@/lib/commerce/welcome";
import { currentUser } from "@/server/session";

/**
 * The first-visit offer for this browser: when it ends (48 hours after the
 * first visit, recorded here, so reloading never restarts it).
 */
export async function POST(request: Request) {
  const parsed = z.object({ anonId: z.string().max(40) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid request" }, { status: 400 });
  const user = await currentUser();
  const w = welcomeWindow(parsed.data.anonId);
  const eligible = WELCOME.pct > 0 && !!w?.active && isFirstOrder(user?.id);
  return Response.json({ eligible, expiresAt: w?.expiresAt ?? null, pct: WELCOME.pct }, { headers: { "Cache-Control": "no-store" } });
}
