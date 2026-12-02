import type { MetadataRoute } from "next";
import { SEO } from "@/lib/settings/live";
import { ensureSettings } from "@/lib/settings/store";
import { listTemplates } from "@/lib/templates/registry";
import { OCCASION_IDS } from "@/remotion/occasions";

/** Every public page, for search engines. */
export default function sitemap(): MetadataRoute.Sitemap {
  ensureSettings();
  const u = (p: string) => `${SEO.siteUrl}${p}`;
  const now = new Date();
  const templates = listTemplates();
  const occasions = OCCASION_IDS.filter((o) => templates.some((t) => t.occasions.includes(o)));
  return [
    { url: u("/"), changeFrequency: "weekly", priority: 1, lastModified: now },
    { url: u("/templates"), changeFrequency: "daily", priority: 0.9, lastModified: now },
    ...(["video", "pdf", "website"] as const).map((f) => ({ url: u(`/templates?format=${f}`), changeFrequency: "daily" as const, priority: 0.8 })),
    ...occasions.map((o) => ({ url: u(`/invitations/${o}`), changeFrequency: "weekly" as const, priority: 0.8 })),
    ...templates.map((t) => ({
      url: u(`/templates/${t.id}`),
      changeFrequency: "monthly" as const,
      priority: 0.7,
      lastModified: new Date(`${t.addedAt}T00:00:00+05:30`),
      images: [u(`/thumbs/${t.id}.webp`)],
    })),
    ...["/faq", "/about", "/contact", "/done-for-you", "/terms", "/privacy", "/refunds"].map((p) => ({ url: u(p), changeFrequency: "monthly" as const, priority: p === "/faq" ? 0.6 : 0.3 })),
  ];
}
