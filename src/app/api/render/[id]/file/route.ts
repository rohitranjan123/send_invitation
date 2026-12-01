import { createReadStream, existsSync, statSync } from "node:fs";
import { Readable } from "node:stream";
import { getJob, outputPath } from "@/lib/render/jobs";

/** Download a finished MP4 or PDF. `?variant=whatsapp` gives the light video copy. */
export async function GET(req: Request, ctx: RouteContext<"/api/render/[id]/file">) {
  const { id } = await ctx.params;
  const job = getJob(id);
  const format = job?.format ?? "mp4";
  const whatsapp = format === "mp4" && new URL(req.url).searchParams.get("variant") === "whatsapp";
  const file = whatsapp ? outputPath(id, format).replace(/\.mp4$/, "-whatsapp.mp4") : outputPath(id, format);
  if (!job || job.stage !== "done" || !existsSync(file)) {
    return Response.json({ error: "Not ready" }, { status: 404 });
  }
  const stream = Readable.toWeb(createReadStream(file)) as ReadableStream;
  return new Response(stream, {
    headers: {
      "Content-Type": format === "mp4" ? "video/mp4" : "application/pdf",
      "Content-Length": String(statSync(file).size),
      "Content-Disposition": `attachment; filename="${job.templateId || "invitation"}-invitation${format === "pdf-vector" ? "-print" : whatsapp ? "-whatsapp" : ""}.${format === "mp4" ? "mp4" : "pdf"}"`,
    },
  });
}
