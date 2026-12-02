import { existsSync } from "node:fs";
import path from "node:path";
import { pricesFor } from "@/lib/commerce/prices";
import { paidCountsByTemplate } from "@/lib/commerce/orders";
import { readJson } from "@/lib/growth/store";
import { isBuiltIn, isHidden, listTemplates, saveCustomTemplate } from "@/lib/templates/registry";

/** Every design with its catalogue details, prices, sales and status. */
export async function GET() {
  const sales = paidCountsByTemplate(0);
  const stats = readJson<Record<string, { likes: string[]; shares: number }>>("template-stats.json", {});
  return Response.json(
    listTemplates({ all: true }).map((t) => ({
      id: t.id,
      name: t.name,
      description: t.description,
      formats: t.formats,
      occasions: t.occasions,
      tradition: t.tradition,
      style: t.style,
      featured: t.featured,
      addedAt: t.addedAt,
      pages: t.defaultSlides.length,
      width: t.width,
      height: t.height,
      hidden: isHidden(t.id),
      builtIn: isBuiltIn(t.id),
      poster: existsSync(path.join(/* turbopackIgnore: true */ process.cwd(), "public/thumbs", `${t.id}.webp`)) ? `/thumbs/${t.id}.webp` : null,
      prices: pricesFor(t.id),
      orders: sales[t.id] ?? 0,
      likes: stats[t.id]?.likes.length ?? 0,
      shares: stats[t.id]?.shares ?? 0,
    })),
  );
}

/** Add a design from its JSON (the template format in src/remotion/schema.ts). */
export async function POST(request: Request) {
  const json = await request.json().catch(() => null);
  try {
    const t = saveCustomTemplate(json);
    return Response.json({ id: t.id });
  } catch (e) {
    const issue = (e as { issues?: { path: (string | number)[]; message: string }[] }).issues?.[0];
    return Response.json({ error: issue ? `${issue.path.join(" › ")}: ${issue.message}` : e instanceof Error ? e.message : String(e) }, { status: 400 });
  }
}
