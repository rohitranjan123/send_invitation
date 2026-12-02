import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AlbumView } from "@/components/invite/AlbumView";
import { inviteDetails } from "@/lib/invites/details";
import { getInvite } from "@/lib/invites/store";
import { projectSchema } from "@/remotion/slides";
import { getTemplate } from "@/lib/templates/registry";

type Props = PageProps<"/i/[slug]/album">;

function load(slug: string) {
  const invite = getInvite(slug);
  const template = invite && getTemplate(invite.templateId);
  const project = invite && projectSchema.safeParse(invite.project);
  if (!invite || !template || !project?.success) return null;
  return { invite, names: inviteDetails(template, project.data).names };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await connection();
  const data = load((await params).slug);
  return {
    title: data ? `${data.names} · Photo album` : "Photo album",
    robots: { index: false, follow: false },
  };
}

async function Album({ params }: Props) {
  await connection();
  const { slug } = await params;
  const data = load(slug);
  if (!data) notFound();
  return <AlbumView slug={slug} names={data.names} initialOpen={data.invite.albumOpen !== false} />;
}

/** Shared photo album for a live invite. */
export default function AlbumPage(props: Props) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#fbf7f1]" />}>
      <Album {...props} />
    </Suspense>
  );
}
