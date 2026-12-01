import { z } from "zod";
import { FUNNEL_EVENTS, track } from "@/lib/growth/store";

const bodySchema = z.object({
  anonId: z.string().regex(/^[A-Za-z0-9-]{8,40}$/),
  event: z.enum(FUNNEL_EVENTS),
  props: z.record(z.string(), z.union([z.string().max(80), z.number()])).default({}),
});

/** First-party, anonymous funnel events (no cookies, no third parties). */
export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new Response(null, { status: 204 });
  track(parsed.data.anonId, parsed.data.event, parsed.data.props);
  return new Response(null, { status: 204 });
}
