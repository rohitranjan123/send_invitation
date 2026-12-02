import { resolveTemplateProps } from "@/lib/props/resolve";
import { enqueueRender, workerIsRunning } from "@/lib/render/jobs";
import { getTemplate } from "@/lib/templates/registry";
import { defaultProject } from "@/remotion/build";

/** Make (or remake) the design's catalogue poster with the render worker. */
export async function POST(_req: Request, ctx: RouteCtx) {
  const { id } = await ctx.params;
  const raw = getTemplate(id);
  if (!raw) return Response.json({ error: "Not found" }, { status: 404 });
  if (!workerIsRunning()) return Response.json({ error: "The render worker isn't running (npm run dev starts it)." }, { status: 503 });
  const template = resolveTemplateProps(raw);
  const project = defaultProject(template, template.occasions[0]);
  const slide = (template.formats.includes("pdf") ? project.slides[0] : project.slides.find((s) => s.type === "couple")) ?? project.slides[0];
  const job = enqueueRender({ template, project: { ...project, slides: [slide] }, music: null, watermark: false }, "poster");
  return Response.json({ jobId: job.id }, { status: 202 });
}
