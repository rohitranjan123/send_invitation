import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { REFERRAL } from "@/lib/commerce/config";
import { resolveTemplateProps } from "@/lib/props/resolve";
import { getTemplate, listTemplates } from "@/lib/templates/registry";
import { SitePreview } from "./SitePreview";

export const metadata: Metadata = { title: "Website invite preview", robots: { index: false } };

export function generateStaticParams() {
  return listTemplates().map((t) => ({ templateId: t.id }));
}

async function Preview({ params }: { params: Promise<{ templateId: string }> }) {
  const { templateId } = await params;
  const template = getTemplate(templateId);
  if (!template) notFound();
  return <SitePreview template={resolveTemplateProps(template)} friendDiscount={REFERRAL.friendDiscount} />;
}

/** The website invite as guests will see it, built from the draft in the editor (this browser only). */
export default function SitePreviewPage({ params }: { params: Promise<{ templateId: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#fbf7f1]" />}>
      <Preview params={params} />
    </Suspense>
  );
}
