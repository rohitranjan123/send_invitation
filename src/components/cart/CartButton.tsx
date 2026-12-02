"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { useCart } from "@/lib/cart/client";

/** The cart in the header, with how many designs are in it. */
export function CartButton() {
  const lines = useCart();
  return (
    <Link href="/cart" aria-label={`Cart, ${lines.length} item${lines.length === 1 ? "" : "s"}`} className="relative flex size-10 items-center justify-center rounded-full text-stone-700 ring-1 ring-stone-300 hover:bg-white">
      <ShoppingBag className="size-4" aria-hidden />
      {lines.length > 0 && <span className="absolute -top-1 -right-1 flex size-5 items-center justify-center rounded-full bg-[#7a1230] text-[11px] font-semibold text-white">{lines.length}</span>}
    </Link>
  );
}

/** "Add to cart" for one design and format; becomes "In cart" once added. */
export function AddToCart({ templateId, name, plan, className = "" }: { templateId: string; name: string; plan: "video" | "pdf" | "website" | "eventPack"; className?: string }) {
  const lines = useCart();
  const inCart = lines.some((l) => l.templateId === templateId && l.plan === plan);
  return inCart ? (
    <Link href="/cart" className={className}>
      <ShoppingBag className="size-4" aria-hidden /> In cart · view
    </Link>
  ) : (
    <button
      type="button"
      onClick={async () => {
        const { cart } = await import("@/lib/cart/client");
        cart.add({ templateId, name, plan, addons: [] });
      }}
      className={className}
    >
      <ShoppingBag className="size-4" aria-hidden /> Add to cart
    </button>
  );
}
