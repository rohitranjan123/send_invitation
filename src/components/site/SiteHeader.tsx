import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { AccountButton } from "@/components/auth/AccountButton";
import { StartButton } from "@/components/start/StartModal";
import { OfferBar } from "./OfferBar";
import { CartButton } from "@/components/cart/CartButton";

/** Top bar shared by the marketing pages. */
export function SiteHeader({ cta = true }: { cta?: boolean }) {
  return (
    <>
    <OfferBar />
    <header className="sticky top-0 z-40 border-b border-stone-900/5 bg-[#fbf7f1]/80 backdrop-blur-xl">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:ring-2 focus:ring-[#b8860b]"
      >
        Skip to content
      </a>
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-5">
        <Link
          href="/"
          className="flex items-baseline gap-1.5 rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#b8860b]"
          aria-label="Invite Studio home"
        >
          <span className="font-display text-2xl font-semibold tracking-tight text-[#6b1020]">
            Invite
          </span>
          <span className="font-display text-2xl text-stone-900 italic">
            Studio
          </span>
        </Link>
        <nav
          aria-label="Main"
          className="ml-auto hidden items-center gap-6 text-sm text-stone-700 sm:flex"
        >
          <Link href="/templates" className="hover:text-stone-950">
            Templates
          </Link>
          <Link href="/#offer" className="hover:text-stone-950">
            What you get
          </Link>
          <Link href="/faq" className="hover:text-stone-950">
            FAQ
          </Link>
          <Link href="/contact" className="hover:text-stone-950">
            Contact
          </Link>
        </nav>
        <div
          className={`flex items-center gap-3 ${cta ? "" : "ml-auto sm:ml-0"}`}
        >
          <CartButton />
          <AccountButton />
          {cta && (
            <StartButton
              className="inline-flex items-center gap-1.5 rounded-full bg-stone-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-stone-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b8860b] sm:ml-0"
            >
              Start free <ArrowRight className="size-4" aria-hidden />
            </StartButton>
          )}
        </div>
      </div>
    </header>
    </>
  );
}
