import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { HostDashboard } from "@/components/invite/HostDashboard";
import { getInvite } from "@/lib/invites/store";
import { getTemplate } from "@/lib/templates/registry";

export const metadata: Metadata = { title: "Manage your invite · Invite Studio", robots: { index: false, follow: false } };

async function Manage({ params }: { params: PageProps<"/i/[slug]/manage">["params"] }) {
  await connection();
  const { slug } = await params;
  const invite = getInvite(slug);
  const template = invite && getTemplate(invite.templateId);
  if (!template) notFound();
  // The manage key is checked by the API; the page itself shows nothing private.
  return <HostDashboard slug={slug} template={template} />;
}

export default function ManagePage({ params }: PageProps<"/i/[slug]/manage">) {
  return (
    <div className="min-h-screen bg-[#fbf7f1] text-stone-900">
      <Suspense fallback={<p className="p-10 text-center text-stone-500">Loading…</p>}>
        <Manage params={params} />
      </Suspense>
    </div>
  );
}
