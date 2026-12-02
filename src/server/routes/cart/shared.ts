import { z } from "zod";
import { ADDONS, PLANS, type AddonId, type PlanId } from "@/lib/commerce/config";
import { FEATURES } from "@/lib/settings/live";
import { getTemplate } from "@/lib/templates/registry";

export const lineSchema = z.object({
  key: z.string().max(80),
  templateId: z.string().max(60),
  plan: z.enum(Object.keys(PLANS) as [PlanId, ...PlanId[]]),
  addons: z.array(z.enum(Object.keys(ADDONS) as [AddonId, ...AddonId[]])).max(3).default([]),
});
export const cartBody = z.object({
  lines: z.array(lineSchema).min(1).max(20),
  code: z.string().max(20).nullish(),
  ref: z.string().max(12).nullish(),
  creditKey: z.string().max(40).nullish(),
  anonId: z.string().max(40).nullish(),
});

/** Every line must be something its design actually comes as. */
export function invalidLine(lines: z.infer<typeof lineSchema>[]): string | null {
  for (const l of lines) {
    const t = getTemplate(l.templateId);
    if (!t) return `Unknown design: ${l.templateId}`;
    const ok = l.plan === "eventPack" ? t.formats.includes("video") : t.formats.includes(l.plan);
    if (!ok) return `${t.name} doesn't come as ${PLANS[l.plan].name}`;
    if (l.plan === "website" && !FEATURES.websiteInvites) return "Website invites aren't on sale right now";
    if (l.addons.includes("mapQr") && !FEATURES.mapQr) return "The map QR add-on isn't on sale right now";
    if (l.addons.includes("matchingPdf") && !t.formats.includes("pdf")) return `${t.name} has no PDF card`;
  }
  return null;
}
