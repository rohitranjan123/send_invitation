import { resolveTemplateProps } from "@/lib/props/resolve";
import { TEMPLATES } from "@/remotion/templates";

let cached: string | null = null;

/** Every design, ready to preview in the browser (library props inlined). Loaded when the start window opens. */
export async function GET() {
  cached ??= JSON.stringify(TEMPLATES.map((t) => resolveTemplateProps(t)));
  return new Response(cached, { headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=300" } });
}
