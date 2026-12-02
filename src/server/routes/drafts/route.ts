import { z } from "zod";
import { saveDraft } from "@/lib/growth/store";
import { musicSchema } from "@/remotion/schema";
import { projectSchema } from "@/remotion/slides";
import { getTemplate } from "@/lib/templates/registry";

const bodySchema = z.object({
  id: z.string().optional(),
  templateId: z.string(),
  format: z.enum(["video", "pdf", "website"]),
  project: projectSchema,
  music: musicSchema.nullable().optional(),
});

/** Save (or update) a draft on the server and get a link to it. */
export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid draft" }, { status: 400 });
  if (!getTemplate(parsed.data.templateId)) return Response.json({ error: "Unknown template" }, { status: 404 });
  const d = saveDraft({ ...parsed.data, music: parsed.data.music ?? null });
  return Response.json({ id: d.id, url: new URL(`/d/${d.id}`, request.url).href });
}
