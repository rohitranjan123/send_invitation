import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LiveInvite } from "@/components/invite/LiveInvite";
import { REFERRAL } from "@/lib/commerce/config";
import { walletForInvite } from "@/lib/commerce/referrals";
import { inviteDetails } from "@/lib/invites/details";
import { getInvite } from "@/lib/invites/store";
import { getOrder, orderUnlocks } from "@/lib/commerce/orders";
import { resolveTemplateProps } from "@/lib/props/resolve";
import type { MusicSettings } from "@/remotion/schema";
import { projectSchema } from "@/remotion/slides";
import { getTemplate } from "@/lib/templates/registry";

type Props = PageProps<"/i/[slug]">;

function load(slug: string) {
  const invite = getInvite(slug);
  const template = invite && getTemplate(invite.templateId);
  const project = invite && projectSchema.safeParse(invite.project);
  if (!invite || !template || !project?.success) return null;
  return { invite, template: resolveTemplateProps(template), project: project.data };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await connection();
  const { slug } = await params;
  const data = load(slug);
  if (!data) return { title: "Invitation" };
  const d = inviteDetails(data.template, data.project);
  const first = d.events[0];
  const description = first ? [first.title, first.dateLabel, first.venue].filter(Boolean).join(" · ") : "You are invited";
  return {
    title: `${d.names} · You are invited`,
    description,
    openGraph: { title: `${d.names} · You are invited`, description, type: "website" },
    robots: { index: false, follow: false }, // private family pages stay out of search engines
  };
}

async function Invite({ params, searchParams }: Props) {
  await connection();
  const { slug } = await params;
  const q = await searchParams;
  const data = load(slug);
  if (!data) notFound();
  const guest = typeof q.to === "string" ? q.to.slice(0, 80) : "";
  return (
    <LiveInvite
      slug={slug}
      template={data.template}
      project={data.project}
      music={(data.invite.music as MusicSettings | null) ?? null}
      updates={data.invite.updates}
      rsvpOpen={data.invite.rsvpOpen}
      guest={guest}
      refCode={walletForInvite(slug).code}
      friendDiscount={REFERRAL.friendDiscount}
      mapQr={orderUnlocks(getOrder(data.invite.orderId), data.invite.templateId, "mapQr") || (data.invite.orderIds ?? []).some((id) => orderUnlocks(getOrder(id), data.invite.templateId, "mapQr"))}
    />
  );
}

/** Public invite page guests open from WhatsApp. */
export default function InvitePage(props: Props) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#fbf7f1]" />}>
      <Invite {...props} />
    </Suspense>
  );
}
