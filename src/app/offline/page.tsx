import type { Metadata } from "next";
import Link from "next/link";
import { WifiOff } from "lucide-react";

export const metadata: Metadata = { title: "You're offline · Invite Studio", robots: { index: false } };

/** Shown by the app when there's no connection and the page wasn't saved. */
export default function OfflinePage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-[#fbf7f1] px-6 text-center text-stone-900">
      <span className="flex size-16 items-center justify-center rounded-full bg-white ring-1 ring-stone-900/10">
        <WifiOff className="size-7 text-[#9b2335]" aria-hidden />
      </span>
      <h1 className="font-display text-4xl">You&apos;re offline</h1>
      <p className="max-w-xs text-stone-600">Your drafts are safe on this phone. Connect to the internet to keep editing, preview or download.</p>
      <Link href="/" className="inline-flex h-12 items-center rounded-full bg-stone-900 px-6 font-medium text-white">
        Try again
      </Link>
    </main>
  );
}
