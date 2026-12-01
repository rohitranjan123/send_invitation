import type { Metadata } from "next";
import { SiteHeader } from "@/components/site/SiteHeader";
import { WhatsAppHelp } from "@/components/site/WhatsAppHelp";
import { StartFlow } from "@/components/start/StartFlow";
import { resolveTemplateProps } from "@/lib/props/resolve";
import { TEMPLATES } from "@/remotion/templates";

export const metadata: Metadata = {
  title: "Start your invitation · Invite Studio",
  description: "See your own names on a video or PDF invitation in under a minute. Free to try.",
};

export default function StartPage() {
  return (
    <div className="min-h-screen bg-[#fbf7f1] text-stone-900">
      <SiteHeader cta={false} />
      <main id="main">
        <StartFlow templates={TEMPLATES.map((t) => resolveTemplateProps(t))} />
      </main>
      <WhatsAppHelp context="guided start" />
    </div>
  );
}
