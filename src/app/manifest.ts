import type { MetadataRoute } from "next";
import { BRAND } from "@/lib/commerce/config";
import { SEO } from "@/lib/settings/live";
import { ensureSettings } from "@/lib/settings/store";

/**
 * The web app manifest: what makes the site installable as an app (home
 * screen icon, full-screen window, splash screen, shortcuts). Links into the
 * site open in the installed app on Android where the browser supports it.
 */
export default function manifest(): MetadataRoute.Manifest {
  ensureSettings();
  return {
    id: "/",
    name: `${BRAND.name}: invitations`,
    short_name: BRAND.name,
    description: SEO.description,
    start_url: "/?utm_source=pwa&utm_medium=app",
    scope: "/",
    display: "standalone",
    display_override: ["standalone", "minimal-ui"],
    orientation: "portrait",
    background_color: "#fbf7f1",
    theme_color: "#7a1230",
    lang: "en-IN",
    dir: "ltr",
    categories: ["lifestyle", "photo", "productivity"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Make an invitation", short_name: "Create", url: "/?start=1&utm_source=pwa&utm_medium=shortcut", icons: [{ src: "/icon-192.png", sizes: "192x192" }] },
      { name: "Templates", url: "/templates?utm_source=pwa&utm_medium=shortcut", icons: [{ src: "/icon-192.png", sizes: "192x192" }] },
      { name: "My invites", url: "/account?utm_source=pwa&utm_medium=shortcut", icons: [{ src: "/icon-192.png", sizes: "192x192" }] },
      { name: "Cart", url: "/cart?utm_source=pwa&utm_medium=shortcut", icons: [{ src: "/icon-192.png", sizes: "192x192" }] },
    ],
    screenshots: [{ src: "/screens/templates.png", sizes: "390x664", type: "image/png", form_factor: "narrow", label: "Browse invitation designs" }],
    prefer_related_applications: false,
    // Open links in the installed app (Chromium), reusing its window. Not yet in Next's manifest type.
    ...({ launch_handler: { client_mode: ["navigate-existing", "auto"] }, handle_links: "preferred" } as object),
  };
}
