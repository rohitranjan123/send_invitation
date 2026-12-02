import type { Metadata } from "next";
import { Suspense } from "react";
import { SiteHeader } from "@/components/site/SiteHeader";
import { LoginPanel } from "./LoginPanel";

export const metadata: Metadata = {
  title: "Sign in · Invite Studio",
  description: "Sign in with WhatsApp, SMS or email to keep your invites and photos on every device.",
  robots: { index: false },
};

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-[#fbf7f1] text-stone-900">
      <SiteHeader cta={false} />
      <main id="main" className="mx-auto grid max-w-5xl items-center gap-10 px-5 py-12 md:grid-cols-[1fr_420px] md:py-20">
        <div className="hidden flex-col gap-4 md:flex">
          <p className="text-xs font-semibold tracking-[0.3em] text-[#9b2335] uppercase">Your account</p>
          <h1 className="font-display text-5xl leading-[1.05]">
            Keep every invite <em className="text-[#9b2335]">in one place</em>.
          </h1>
          <ul className="flex flex-col gap-2 text-stone-700">
            <li>· Your drafts, downloads and live invite pages, on any device</li>
            <li>· Your photos library, ready for every slide</li>
            <li>· Guest replies and personal links without hunting for the management link</li>
          </ul>
          <p className="text-sm text-stone-500">You can also carry on without an account; sign in any time to keep your work.</p>
        </div>
        <section aria-labelledby="signin" className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-stone-900/5 sm:p-8">
          <h2 id="signin" className="mb-5 font-display text-3xl">
            Sign in or sign up
          </h2>
          <Suspense fallback={<div className="h-64" aria-hidden />}>
            <LoginPanel />
          </Suspense>
        </section>
      </main>
    </div>
  );
}
