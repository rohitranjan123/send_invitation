import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ArrowRight, ExternalLink, Plus, Settings } from "lucide-react";
import { SiteHeader } from "@/components/site/SiteHeader";
import { currentUser } from "@/lib/auth/session";
import { inr, PLANS } from "@/lib/commerce/config";
import { ordersForUser } from "@/lib/commerce/orders";
import { invitesForUser } from "@/lib/invites/store";
import { getTemplate } from "@/lib/templates/registry";
import { AccountDetails } from "./AccountDetails";
import { headers } from "next/headers";
import { ReferralCard } from "@/components/invite/ReferralCard";
import { REFERRAL } from "@/lib/commerce/config";
import { balance, walletForUser } from "@/lib/commerce/referrals";
import { StartButton } from "@/components/start/StartModal";

export const metadata: Metadata = { title: "My account · Invite Studio", robots: { index: false } };

const when = (t: number) => new Date(t).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

async function Account() {
  await connection();
  const user = await currentUser();
  if (!user) redirect("/login?next=/account");
  const invites = invitesForUser(user.id);
  const wallet = walletForUser(user.id);
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000"}`;
  const orders = ordersForUser(user.id);

  return (
    <main id="main" className="mx-auto flex max-w-5xl flex-col gap-8 px-5 py-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.3em] text-[#9b2335] uppercase">My account</p>
          <h1 className="font-display text-5xl">{user.name || "Welcome"}</h1>
        </div>
        <StartButton
          className="inline-flex h-11 items-center gap-2 rounded-full bg-gradient-to-br from-[#9b2335] to-[#6b1020] px-5 font-medium text-amber-50 shadow-[0_12px_30px_-12px_rgba(107,16,32,0.7)] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b8860b]"
        >
          <Plus className="size-4" aria-hidden /> Create a new invitation
        </StartButton>
      </header>

      <section aria-labelledby="invites" className="flex flex-col gap-3">
        <h2 id="invites" className="text-lg font-semibold">
          Live invites
        </h2>
        {invites.length === 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-5 text-sm text-stone-600 ring-1 ring-stone-200">
            <p>None yet. After you buy a design, “Create my invite link” makes a page where guests reply; it will be listed here.</p>
            <StartButton className="inline-flex items-center gap-1 font-medium text-[#7a1230] underline-offset-4 hover:underline">
              Make your first invite <ArrowRight className="size-4" aria-hidden />
            </StartButton>
          </div>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {invites.map((i) => (
              <li key={i.slug} className="flex flex-col gap-3 rounded-2xl bg-white p-5 ring-1 ring-stone-200">
                <div>
                  <p className="font-display text-2xl">{getTemplate(i.templateId)?.name ?? i.templateId}</p>
                  <p className="text-xs text-stone-500">Updated {when(i.updatedAt)}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <a href={`/i/${i.slug}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm ring-1 ring-stone-300 hover:bg-stone-50">
                    <ExternalLink className="size-4" aria-hidden /> Guest page
                  </a>
                  <a href={`/i/${i.slug}/manage?key=${i.manageKey}`} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-stone-900 px-3 text-sm text-white hover:bg-stone-800">
                    <Settings className="size-4" aria-hidden /> Guest list and replies
                  </a>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ReferralCard
        origin={origin}
        r={{
          code: wallet.code,
          creditKey: wallet.creditKey,
          friends: wallet.earned.length,
          balance: balance(wallet),
          friendDiscount: REFERRAL.friendDiscount,
          referrerCredit: REFERRAL.referrerCredit,
        }}
      />

      <section aria-labelledby="orders" className="flex flex-col gap-3">
        <h2 id="orders" className="text-lg font-semibold">
          Purchases
        </h2>
        {orders.length === 0 ? (
          <p className="rounded-2xl bg-white p-5 text-sm text-stone-600 ring-1 ring-stone-200">Nothing bought while signed in yet.</p>
        ) : (
          <ul className="divide-y divide-stone-100 rounded-2xl bg-white ring-1 ring-stone-200">
            {orders.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center gap-3 p-4 text-sm">
                <span className="font-medium">{getTemplate(o.templateId)?.name ?? o.templateId}</span>
                <span className="text-stone-600">{PLANS[o.plan].name}</span>
                <span className="text-stone-500">{o.paidAt ? when(o.paidAt) : ""}</span>
                <span className="ml-auto tabular-nums">{inr(o.amount)}</span>
                <Link href={`/editor/${o.templateId}`} className="text-[#7a1230] underline underline-offset-4">
                  Open and download
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <AccountDetails initial={{ name: user.name, email: user.email, phone: user.phone, hasPassword: !!user.passwordHash, photos: user.photos }} />
    </main>
  );
}

/** Signed-in home: live invites, purchases, photos and sign-in details. */
export default function AccountPage() {
  return (
    <div className="min-h-screen bg-[#fbf7f1] text-stone-900">
      <SiteHeader cta={false} />
      <Suspense fallback={<p className="p-10 text-center text-stone-500">Loading…</p>}>
        <Account />
      </Suspense>
    </div>
  );
}
