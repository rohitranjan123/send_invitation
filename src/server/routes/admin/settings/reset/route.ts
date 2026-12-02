import { z } from "zod";
import { resetSettings } from "@/lib/settings/store";

const sections = ["brand", "contact", "legal", "features", "content", "seo", "commerce", "faq", "admins"] as const;

/** Put one section (or everything) back to the values in the code. */
export async function POST(request: Request) {
  const parsed = z.object({ section: z.enum(sections).optional() }).safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return Response.json({ error: "Invalid request" }, { status: 400 });
  return Response.json(resetSettings(parsed.data.section));
}
