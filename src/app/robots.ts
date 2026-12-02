import type { MetadataRoute } from "next";
import { SEO } from "@/lib/settings/live";
import { ensureSettings } from "@/lib/settings/store";

/** Search engines may read the public pages; private pages (editor, invites, account, panel) stay out. */
export default function robots(): MetadataRoute.Robots {
  ensureSettings();
  const privatePaths = ["/admin", "/api/", "/editor/", "/i/", "/d/", "/review/", "/account", "/login", "/cart", "/print/", "/dev/", "/site-preview/"];
  const ai = ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "Claude-User", "PerplexityBot", "Google-Extended", "Applebot-Extended", "CCBot"];
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: privatePaths }, ...ai.map((userAgent) => (SEO.allowAiCrawlers ? { userAgent, allow: "/", disallow: privatePaths } : { userAgent, disallow: "/" }))],
    sitemap: `${SEO.siteUrl}/sitemap.xml`,
    host: SEO.siteUrl,
  };
}
