import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Cormorant_Garamond, Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { RefCapture } from "@/components/site/RefCapture";
import { SettingsBoot } from "@/components/site/SettingsBoot";
import { publicSettings, SEO } from "@/lib/settings/live";
import { BRAND } from "@/lib/commerce/config";
import { CONTACT } from "@/lib/site/contact";
import { ensureSettings } from "@/lib/settings/store";
import { StartModal } from "@/components/start/StartModal";
import { TemplatePreviewHost } from "@/components/catalog/TemplatePreview";
import { AppShell } from "@/components/app/AppShell";
import { TooltipProvider } from "@/components/ui/tooltip";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const display = Cormorant_Garamond({
  variable: "--font-display-family",
  subsets: ["latin"],
  weight: ["500", "600"],
  style: ["normal", "italic"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/** Site-wide defaults for search and social previews; pages add their own titles and images. */
export function generateMetadata(): Metadata {
  ensureSettings();
  return {
    metadataBase: new URL(SEO.siteUrl),
    title: { default: SEO.title, template: "%s" },
    description: SEO.description,
    keywords: SEO.keywords,
    applicationName: BRAND.name,
    alternates: { canonical: "/" },
    openGraph: { type: "website", siteName: BRAND.name, locale: "en_IN", title: SEO.title, description: SEO.description, url: "/" },
    twitter: { card: "summary_large_image", title: SEO.title, description: SEO.description },
    robots: { index: true, follow: true, "max-image-preview": "large" },
    ...(SEO.googleVerification ? { verification: { google: SEO.googleVerification } } : {}),
    // Installed on an iPhone home screen: full screen, our name under the icon.
    appleWebApp: { capable: true, title: BRAND.name, statusBarStyle: "default" },
    formatDetection: { telephone: false },
    manifest: "/manifest.webmanifest",
  };
}

/** Phone screen: edge to edge (notch-aware), browser bars in the brand colour. */
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbf7f1" },
    { media: "(prefers-color-scheme: dark)", color: "#7a1230" },
  ],
};

/** Who we are, for search engines and AI answer engines. */
function SiteJsonLd() {
  const data = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: BRAND.name,
      url: SEO.siteUrl,
      logo: `${SEO.siteUrl}/icon.png`,
      email: CONTACT.email,
      telephone: CONTACT.phone,
      contactPoint: [{ "@type": "ContactPoint", contactType: "customer support", telephone: CONTACT.phone, email: CONTACT.email, availableLanguage: ["English", "Hindi"], areaServed: "IN" }],
      sameAs: CONTACT.social.filter((x) => x.url.startsWith("https://")).map((x) => x.url),
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: BRAND.name,
      url: SEO.siteUrl,
      potentialAction: { "@type": "SearchAction", target: `${SEO.siteUrl}/templates?q={search_term_string}`, "query-input": "required name=search_term_string" },
    },
  ];
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />;
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${display.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <SettingsBoot initial={publicSettings(ensureSettings())} />
        <SiteJsonLd />
        <TooltipProvider>{children}</TooltipProvider>
        <RefCapture />
        <Suspense fallback={null}>
          <StartModal />
        </Suspense>
        <TemplatePreviewHost />
        <Suspense fallback={null}>
          <AppShell />
        </Suspense>
      </body>
    </html>
  );
}
