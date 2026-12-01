import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { getDraft } from "@/lib/growth/store";

async function OpenDraft({ params }: { params: PageProps<"/d/[id]">["params"] }) {
  const { id } = await params;
  const d = getDraft(id);
  if (!d) notFound();
  redirect(`/editor/${d.templateId}?format=${d.format}&draft=${d.id}`);
  return null;
}

/** Short share link for a saved draft: opens it in the editor. */
export default function DraftLink({ params }: PageProps<"/d/[id]">) {
  return (
    <Suspense fallback={<p className="p-8 text-center text-stone-500">Opening the invite…</p>}>
      <OpenDraft params={params} />
    </Suspense>
  );
}
