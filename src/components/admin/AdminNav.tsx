"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BadgePercent,
  BarChart3,
  Gauge,
  HelpCircle,
  Inbox,
  LayoutTemplate,
  ListChecks,
  MessageSquare,
  Palette,
  Scale,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Star,
  Tags,
  ToggleRight,
  Users,
  Wand2,
} from "lucide-react";

const GROUPS = [
  { title: "Overview", items: [["/admin", "Dashboard", Gauge], ["/admin/growth", "Funnel and leads", BarChart3]] },
  { title: "Sell", items: [["/admin/orders", "Orders", ShoppingBag], ["/admin/customers", "Customers", Users], ["/admin/pricing", "Prices and sales", Tags], ["/admin/offers", "Coupons and offers", BadgePercent]] },
  { title: "Catalogue", items: [["/admin/templates", "Templates", LayoutTemplate], ["/admin/props", "Prop library", Palette], ["/admin/vectorize", "Art to props", Wand2]] },
  { title: "Site", items: [["/admin/features", "Features", ToggleRight], ["/admin/content", "Content and SEO", SlidersHorizontal], ["/admin/faq", "FAQ", HelpCircle], ["/admin/legal", "Legal details", Scale]] },
  { title: "People", items: [["/admin/messages", "Messages", MessageSquare], ["/admin/requests", "Made-for-you", Inbox], ["/admin/reviews", "Reviews", Star], ["/admin/team", "Team", ShieldCheck]] },
] as const;

/** The control panel's menu. */
export function AdminNav() {
  const path = usePathname();
  return (
    <nav aria-label="Control panel" className="flex flex-col gap-5">
      <Link href="/admin" className="px-3 font-display text-2xl text-[#6b1020]">
        Control <em className="text-stone-900">panel</em>
      </Link>
      {GROUPS.map((g) => (
        <div key={g.title} className="flex flex-col gap-0.5">
          <p className="px-3 pb-1 text-[11px] font-semibold tracking-[0.2em] text-stone-400 uppercase">{g.title}</p>
          {g.items.map(([href, label, Icon]) => {
            const active = href === "/admin" ? path === "/admin" : path.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm ${active ? "bg-[#7a1230] text-white" : "text-stone-700 hover:bg-white"}`}
              >
                <Icon className="size-4" aria-hidden /> {label}
              </Link>
            );
          })}
        </div>
      ))}
      <Link href="/" className="flex items-center gap-2 px-3 text-sm text-stone-500 hover:text-stone-900">
        <ListChecks className="size-4" aria-hidden /> View the site
      </Link>
    </nav>
  );
}
