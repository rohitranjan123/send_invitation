import type { Metadata } from "next";
import { CartView } from "@/components/cart/CartView";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";

export const metadata: Metadata = { title: "Cart · Invite Studio", robots: { index: false } };

/** The cart page. */
export default function CartPage() {
  return (
    <div className="min-h-screen bg-[#fbf7f1] text-stone-900">
      <SiteHeader cta={false} />
      <main id="main" className="mx-auto max-w-6xl px-5 py-10">
        <CartView />
      </main>
      <SiteFooter />
    </div>
  );
}
