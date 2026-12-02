import { connection } from "next/server";
import { llmsText } from "@/lib/seo/llms";

/** /llms-full.txt: the summary plus every question and answer. */
export async function GET() {
  await connection(); // prices and sales change, so build it per request
  return new Response(llmsText(true), { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
