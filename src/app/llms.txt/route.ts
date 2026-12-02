import { connection } from "next/server";
import { llmsText } from "@/lib/seo/llms";

/** /llms.txt: a short, factual summary of the site for AI assistants. */
export async function GET() {
  await connection(); // prices and sales change, so build it per request
  return new Response(llmsText(false), { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
