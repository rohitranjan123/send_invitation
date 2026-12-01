import { getJob } from "@/lib/render/jobs";

/** Poll an export's progress. */
export async function GET(_req: Request, ctx: RouteCtx) {
  const { id } = await ctx.params;
  const job = getJob(id);
  if (!job) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json({
    ...job,
    downloadUrl: job.stage === "done" ? `/api/render/${job.id}/file` : null,
  });
}
