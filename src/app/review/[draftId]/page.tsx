import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ReviewRoom } from "@/components/invite/ReviewRoom";
import { getDraft } from "@/lib/growth/store";
import { inviteDetails } from "@/lib/invites/details";
import { resolveTemplateProps } from "@/lib/props/resolve";
import { projectSchema } from "@/remotion/slides";
import { getTemplate } from "@/lib/templates/registry";

export const metadata: Metadata = { title: "Review the invite · Invite Studio", robots: { index: false, follow: false } };

async function Room({ params }: { params: PageProps<"/review/[draftId]">["params"] }) {
  await connection();
  const { draftId } = await params;
  const draft = getDraft(draftId);
  const template = draft && getTemplate(draft.templateId);
  const project = draft && projectSchema.safeParse(draft.project);
  if (!draft || !template || !project?.success) notFound();
  const t = resolveTemplateProps(template);
  return <ReviewRoom draftId={draftId} template={t} project={project.data} names={inviteDetails(t, project.data).names} />;
}

/** Where family members review a draft and leave comments. */
export default function ReviewPage({ params }: PageProps<"/review/[draftId]">) {
  return (
    <div className="min-h-screen bg-[#fbf7f1] text-stone-900">
      <Suspense fallback={<p className="p-10 text-center text-stone-500">Loading the draft…</p>}>
        <Room params={params} />
      </Suspense>
    </div>
  );
}
