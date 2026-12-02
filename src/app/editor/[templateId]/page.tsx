import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Editor } from "@/components/editor/Editor";
import { resolveTemplateProps } from "@/lib/props/resolve";
import { OCCASION_IDS, type OccasionId } from "@/remotion/occasions";
import { getTemplate, listTemplates } from "@/lib/templates/registry";

export function generateStaticParams() {
  return listTemplates().map((t) => ({ templateId: t.id }));
}

export async function generateMetadata({ params }: PageProps<"/editor/[templateId]">) {
  const { templateId } = await params;
  return { title: `${getTemplate(templateId)?.name ?? "Template"} · Invite Studio` };
}

type Props = PageProps<"/editor/[templateId]">;

async function EditorForTemplate({ params, searchParams }: { params: Props["params"]; searchParams: Props["searchParams"] }) {
  const { templateId } = await params;
  const query = await searchParams;
  const template = getTemplate(templateId);
  if (!template) notFound();
  // Every design can also be a website invite, built from the same slides.
  const format = query.format === "website" && template.formats.includes("website") ? "website" : query.format === "pdf" && template.formats.includes("pdf") ? "pdf" : template.formats.includes("video") ? "video" : "pdf";
  const occasion = OCCASION_IDS.includes(query.occasion as OccasionId) ? (query.occasion as OccasionId) : undefined;
  // Library props are picked and inlined here, on the server.
  const draftId = typeof query.draft === "string" && /^[A-Za-z0-9]{10}$/.test(query.draft) ? query.draft : undefined;
  // ?quick=1: arrived from the guided start with names filled in, so lead with "ready to download".
  const quick = query.quick === "1";
  return <Editor key={`${format}-${occasion}-${draftId}`} template={resolveTemplateProps(template)} format={format} occasion={occasion} draftId={draftId} quick={quick} />;
}

export default function EditorPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f7f2ea]" />}>
      <EditorForTemplate params={params} searchParams={searchParams} />
    </Suspense>
  );
}
