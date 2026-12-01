import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import type { PropEntry } from "@/lib/props/types";
import { applyRoles, ROLES } from "@/lib/vectorize/pipeline";

const ROOT = /* turbopackIgnore: true */ process.cwd();
const DIR = path.join(ROOT, "public/props/svg/traced");
const MANIFEST = path.join(ROOT, "public/props/traced.json");

const bodySchema = z.object({
  name: z.string().trim().min(2).max(60),
  category: z.enum(["arch", "border", "corner", "divider", "frame", "hanging", "icon", "mandala", "paisley", "rangoli", "toran", "character", "deity", "scene"]),
  events: z.array(z.string().max(30)).max(20).default([]),
  svg: z.string().min(20).max(3_000_000),
  roles: z.record(z.string().regex(/^#[0-9A-F]{6}$/), z.enum([...ROLES, "keep"])),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  source: z.string().max(200).default(""),
});

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);

/** Save a traced SVG into the prop library (public/props/traced.json, kept apart from generated props). */
export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Invalid request" }, { status: 400 });
  const b = parsed.data;
  if (!/^<svg[\s>]/.test(b.svg) || /<script|on\w+=|href=["']?(?!#)/i.test(b.svg)) return Response.json({ error: "Not a clean SVG" }, { status: 400 });

  const id = `traced-${slug(b.name)}`;
  const svg = applyRoles(b.svg, b.roles);
  mkdirSync(DIR, { recursive: true });
  writeFileSync(path.join(DIR, `${id}.svg`), svg);

  let entries: PropEntry[] = [];
  try {
    entries = JSON.parse(readFileSync(MANIFEST, "utf8"));
  } catch {
    // first one
  }
  const usedRoles = [...new Set(Object.values(b.roles).filter((r) => r !== "keep"))] as PropEntry["colorRoles"];
  const ratio = b.width / b.height;
  const entry: PropEntry = {
    id,
    category: b.category,
    subcategory: "traced",
    file: `props/svg/traced/${id}.svg`,
    width: b.width,
    height: b.height,
    bytes: Buffer.byteLength(svg),
    tags: [b.category, "traced", "illustration"],
    events: b.events,
    density: svg.length > 200_000 ? "rich" : svg.length > 60_000 ? "medium" : "light",
    orientation: ratio > 1.2 ? "horizontal" : ratio < 0.83 ? "vertical" : "square",
    layerRole: b.category === "scene" ? "background" : b.category === "character" || b.category === "deity" ? "foreground" : "middle",
    anchor: "center",
    colorRoles: usedRoles,
    recolourable: usedRoles.length > 0,
    animatable: true,
    source: { type: "traced", generator: "src/lib/vectorize", params: { from: b.source } },
    licence: "Own artwork (AI-assisted); check the generator's terms before commercial use",
  };
  writeFileSync(MANIFEST, JSON.stringify([...entries.filter((e) => e.id !== id), entry], null, 1));
  return Response.json(entry);
}
