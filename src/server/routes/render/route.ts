import { z } from "zod";
import { MUSIC_SRC } from "@/lib/music/types";
import { musicSchema } from "@/remotion/schema";
import { projectSchema } from "@/remotion/slides";
import { getOrder, orderUnlocks } from "@/lib/commerce/orders";
import { resolveTemplateProps } from "@/lib/props/resolve";
import { enqueueRender, workerIsRunning } from "@/lib/render/jobs";
import { getTemplate } from "@/remotion/templates";

const bodySchema = z.object({
  templateId: z.string(),
  project: projectSchema,
  format: z.enum(["mp4", "pdf", "pdf-vector"]).default("mp4"),
  /** A paid order removes the watermark. */
  orderId: z.string().optional(),
  music: musicSchema.nullable().optional(),
});

/** Queue an MP4 export. Returns a job id to poll. */
export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid request" }, { status: 400 });

  const template = getTemplate(parsed.data.templateId);
  if (!template) return Response.json({ error: "Unknown template" }, { status: 404 });

  if (!workerIsRunning()) {
    return Response.json(
      { error: "The render worker isn't running. Start it with `npm run worker` (or use `npm run dev`, which starts both)." },
      { status: 503 },
    );
  }

  // Music must come from our library or an upload; the renderer fetches it
  // over HTTP from this server, so give it an absolute URL.
  let music = parsed.data.music ?? null;
  if (music) {
    if (!MUSIC_SRC.test(music.src)) return Response.json({ error: "Unknown music file" }, { status: 400 });
    music = { ...music, src: new URL(music.src, request.url).href };
  }

  // Customer photos are fetched by the renderer over HTTP, like music.
  // Stickers and library art are files in /public, which the renderer bundles.
  const PHOTO = /^\/api\/photos\/[a-f0-9]{40}(-cutout\.png|\.webp)$/;
  const STATIC = /^(stickers|props\/svg|art)\/[a-z0-9/_.-]+\.(svg|png|webp)$/;
  const absolute = (src: string) => new URL(src, request.url).href;
  const project = { ...parsed.data.project, globals: { ...parsed.data.project.globals } };
  const photo = project.globals.photo;
  if (photo) {
    if (!PHOTO.test(photo)) return Response.json({ error: "Unknown photo" }, { status: 400 });
    project.globals.photo = absolute(photo);
  }
  for (const slide of project.slides) {
    if (slide.values.photo && slide.values.photo !== "none") {
      if (!PHOTO.test(slide.values.photo)) return Response.json({ error: "Unknown photo" }, { status: 400 });
      slide.values = { ...slide.values, photo: absolute(slide.values.photo) };
    }
    for (const item of slide.photos ?? []) {
      if (PHOTO.test(item.src)) item.src = absolute(item.src);
      else if (!STATIC.test(item.src)) return Response.json({ error: "Unknown photo" }, { status: 400 });
    }
  }

  const job = enqueueRender(
    {
      template: resolveTemplateProps(template),
      project,
      music,
      watermark: !orderUnlocks(getOrder(parsed.data.orderId), template.id, parsed.data.format === "mp4" ? "video" : "pdf"),
    },
    parsed.data.format,
  );
  return Response.json({ jobId: job.id }, { status: 202 });
}
